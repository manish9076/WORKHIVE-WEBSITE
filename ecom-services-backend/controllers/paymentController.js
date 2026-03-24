// controllers/paymentController.js
const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const User = require('../models/User');
const { sendPaymentSuccessEmail, sendPaymentFailedEmail } = require('../services/emailService');

// PhonePe Configuration
const getPhonePeConfig = () => {
    const isProduction = process.env.NODE_ENV === 'production';
    return {
        clientId: process.env.PHONEPE_CLIENT_ID,
        clientSecret: process.env.PHONEPE_CLIENT_SECRET,
        clientVersion: process.env.PHONEPE_CLIENT_VERSION || '1',
        merchantId: process.env.PHONEPE_MERCHANT_ID,
        tokenBaseUrl: isProduction
            ? 'https://api.phonepe.com/apis/identity-manager'
            : 'https://api-preprod.phonepe.com/apis/pg-sandbox',
        paymentBaseUrl: isProduction
            ? 'https://api.phonepe.com/apis/pg'
            : 'https://api-preprod.phonepe.com/apis/pg-sandbox',
        frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173'
    };
};

/**
 * Fetch access token from PhonePe
 */
async function fetchAccessToken() {
    const config = getPhonePeConfig();
    const tokenUrl = `${config.tokenBaseUrl}/v1/oauth/token`;

    const formData = new URLSearchParams();
    formData.append('client_id', config.clientId);
    formData.append('client_secret', config.clientSecret);
    formData.append('client_version', config.clientVersion);
    formData.append('grant_type', 'client_credentials');

    const response = await fetch(tokenUrl, {
        method: 'POST',
        body: formData,
        headers: {
            'Accept': '*/*',
            'Content-Type': 'application/x-www-form-urlencoded',
        },
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Token request failed with status ${response.status}: ${errorText || 'Unknown error'}`);
    }

    const tokenResponse = await response.json();

    if (!tokenResponse.access_token) {
        throw new Error(`No access token received: ${tokenResponse.error_description || 'Unknown error'}`);
    }

    return tokenResponse;
}

/**
 * Generate unique merchant order ID - short format
 */
function generateMerchantOrderId() {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `WH${timestamp}${random}`;
}

/**
 * Initiate payment for a booking
 */
exports.initiatePayment = async (req, res) => {
    try {
        const { bookingId } = req.body;

        if (!bookingId) {
            return res.status(400).json({ message: 'Booking ID is required' });
        }

        // Find the booking
        const booking = await Booking.findById(bookingId);
        if (!booking) {
            return res.status(404).json({ message: 'Booking not found' });
        }

        // Check if user owns this booking
        if (String(booking.user) !== String(req.user._id)) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        // Check if booking is already paid
        if (booking.paymentStatus === 'paid') {
            return res.status(400).json({ message: 'Booking is already paid' });
        }

        // Check if there's an existing pending payment
        const existingPayment = await Payment.findOne({
            booking: bookingId,
            status: { $in: ['initiated', 'pending'] }
        });

        if (existingPayment && existingPayment.paymentLink) {
            // Check if payment is still valid (not expired)
            if (existingPayment.expireAt && new Date(existingPayment.expireAt) > new Date()) {
                return res.json({
                    success: true,
                    paymentLink: existingPayment.paymentLink,
                    merchantOrderId: existingPayment.merchantOrderId,
                    paymentId: existingPayment._id
                });
            }
        }

        // Generate merchant order ID
        const merchantOrderId = generateMerchantOrderId();
        const config = getPhonePeConfig();

        // Fetch access token
        let tokenResponse;
        try {
            tokenResponse = await fetchAccessToken();
        } catch (error) {
            console.error('Token fetch error:', error);
            return res.status(500).json({
                message: 'Failed to connect to payment gateway',
                error: error.message
            });
        }

        // Create payment record
        const payment = await Payment.create({
            user: req.user._id,
            booking: bookingId,
            merchantOrderId,
            amount: booking.total,
            status: 'initiated'
        });

        // Update booking with payment reference
        booking.payment = payment._id;
        booking.merchantOrderId = merchantOrderId;
        await booking.save();

        // Generate payment link from PhonePe
        try {
            const paymentUrl = `${config.paymentBaseUrl}/checkout/v2/pay`;
            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `O-Bearer ${tokenResponse.access_token}`,
            };

            const redirectUrl = `${config.frontendUrl}/payment-status?merchantOrderId=${merchantOrderId}`;

            const body = {
                merchantOrderId: merchantOrderId,
                amount: Math.round(booking.total * 100), // Convert to paise
                paymentFlow: {
                    type: 'PG_CHECKOUT',
                    message: `Payment for WorkHive Booking #${bookingId}`,
                    merchantUrls: {
                        redirectUrl: redirectUrl,
                    },
                },
            };

            const response = await fetch(paymentUrl, {
                method: 'POST',
                headers,
                body: JSON.stringify(body),
            });

            const paymentData = await response.json();

            if (!response.ok) {
                // Update payment status to failed
                payment.status = 'failed';
                payment.errorDetails = {
                    code: paymentData.code || 'UNKNOWN',
                    message: paymentData.message || response.statusText
                };
                payment.rawResponse = paymentData;
                await payment.save();

                return res.status(500).json({
                    message: 'Failed to create payment',
                    error: paymentData.message || 'Payment gateway error'
                });
            }

            // Update payment record with PhonePe response
            payment.phonePeOrderId = paymentData.orderId;
            payment.paymentLink = paymentData.redirectUrl;
            payment.phonePeState = paymentData.state;
            payment.status = 'pending';
            if (paymentData.expireAt) {
                payment.expireAt = new Date(paymentData.expireAt);
            }
            payment.rawResponse = paymentData;
            await payment.save();

            res.json({
                success: true,
                paymentLink: paymentData.redirectUrl,
                merchantOrderId,
                phonePeOrderId: paymentData.orderId,
                paymentId: payment._id,
                expireAt: paymentData.expireAt
            });

        } catch (error) {
            console.error('Payment creation error:', error);
            payment.status = 'failed';
            payment.errorDetails = {
                code: 'NETWORK_ERROR',
                message: error.message
            };
            await payment.save();

            return res.status(500).json({
                message: 'Failed to create payment',
                error: error.message
            });
        }

    } catch (err) {
        console.error('Initiate payment error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

/**
 * Check payment status
 */
exports.checkPaymentStatus = async (req, res) => {
    try {
        const { merchantOrderId } = req.params;

        if (!merchantOrderId) {
            return res.status(400).json({ message: 'Merchant Order ID is required' });
        }

        // Find the payment
        const payment = await Payment.findOne({ merchantOrderId }).populate('booking');
        if (!payment) {
            return res.status(404).json({ message: 'Payment not found' });
        }

        const config = getPhonePeConfig();

        // Fetch access token
        let tokenResponse;
        try {
            tokenResponse = await fetchAccessToken();
        } catch (error) {
            console.error('Token fetch error:', error);
            return res.status(500).json({
                message: 'Failed to connect to payment gateway',
                error: error.message
            });
        }

        // Check status from PhonePe
        try {
            const statusUrl = `${config.paymentBaseUrl}/checkout/v2/order/${merchantOrderId}/status?details=true`;
            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `O-Bearer ${tokenResponse.access_token}`,
            };

            const response = await fetch(statusUrl, {
                method: 'GET',
                headers,
            });

            const statusData = await response.json();

            if (!response.ok) {
                return res.status(response.status).json({
                    message: 'Failed to check payment status',
                    error: statusData.message || 'Status check failed'
                });
            }

            // Update payment record
            payment.phonePeState = statusData.state;
            payment.rawResponse = statusData;

            if (statusData.paymentDetails && statusData.paymentDetails.length > 0) {
                const pd = statusData.paymentDetails[0];
                payment.paymentDetails = {
                    paymentMode: pd.paymentMode,
                    transactionId: pd.transactionId,
                    timestamp: pd.timestamp ? new Date(pd.timestamp) : null,
                    rail: pd.rail,
                    instrument: pd.instrument
                };
            }

            if (statusData.metaInfo) {
                payment.metaInfo = statusData.metaInfo;
            }

            // Update payment status based on PhonePe state
            if (statusData.state === 'COMPLETED') {
                payment.status = 'completed';

                // Update booking payment status
                if (payment.booking) {
                    await Booking.findByIdAndUpdate(payment.booking._id || payment.booking, {
                        paymentStatus: 'paid',
                        status: 'confirmed' // Auto-confirm booking on successful payment
                    });
                }

                // Send payment success email
                const booking = await Booking.findById(payment.booking._id || payment.booking).populate('user', 'name email');
                if (booking?.user?.email) {
                    sendPaymentSuccessEmail(booking.user.email, {
                        userName: booking.user.name || 'Customer',
                        transactionId: payment.paymentDetails?.transactionId || payment.merchantOrderId,
                        merchantOrderId: payment.merchantOrderId,
                        amount: payment.amount,
                        paymentMode: payment.paymentDetails?.paymentMode || 'Online'
                    }).catch(err => {
                        console.error('Failed to send payment success email:', err);
                    });
                }
            } else if (statusData.state === 'FAILED') {
                payment.status = 'failed';

                // Send payment failed email
                const booking = await Booking.findById(payment.booking._id || payment.booking).populate('user', 'name email');
                if (booking?.user?.email) {
                    sendPaymentFailedEmail(booking.user.email, {
                        userName: booking.user.name || 'Customer',
                        merchantOrderId: payment.merchantOrderId,
                        amount: payment.amount
                    }).catch(err => {
                        console.error('Failed to send payment failed email:', err);
                    });
                }
            }

            await payment.save();

            // Get updated booking
            const booking = await Booking.findById(payment.booking._id || payment.booking);

            res.json({
                success: true,
                payment: {
                    merchantOrderId: payment.merchantOrderId,
                    phonePeOrderId: payment.phonePeOrderId,
                    amount: payment.amount,
                    status: payment.status,
                    phonePeState: payment.phonePeState,
                    paymentDetails: payment.paymentDetails
                },
                booking: booking ? {
                    _id: booking._id,
                    status: booking.status,
                    paymentStatus: booking.paymentStatus,
                    total: booking.total
                } : null
            });

        } catch (error) {
            console.error('Status check error:', error);
            return res.status(500).json({
                message: 'Failed to check payment status',
                error: error.message
            });
        }

    } catch (err) {
        console.error('Check payment status error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

/**
 * Get payment details by ID
 */
exports.getPaymentById = async (req, res) => {
    try {
        const { id } = req.params;

        const payment = await Payment.findById(id)
            .populate('booking')
            .populate('user', 'name email');

        if (!payment) {
            return res.status(404).json({ message: 'Payment not found' });
        }

        // Check ownership or admin
        if (String(payment.user._id) !== String(req.user._id) && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized' });
        }

        res.json(payment);
    } catch (err) {
        console.error('Get payment error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

/**
 * Get user's payments
 */
exports.getUserPayments = async (req, res) => {
    try {
        const payments = await Payment.find({ user: req.user._id })
            .populate('booking')
            .sort({ createdAt: -1 });

        res.json(payments);
    } catch (err) {
        console.error('Get user payments error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

/**
 * Admin: Get all payments
 */
exports.getAllPayments = async (req, res) => {
    try {
        const { status, page = 1, limit = 20 } = req.query;

        const query = {};
        if (status) query.status = status;

        const payments = await Payment.find(query)
            .populate('user', 'name email')
            .populate('booking')
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(Number(limit));

        const total = await Payment.countDocuments(query);

        res.json({
            payments,
            pagination: {
                page: Number(page),
                limit: Number(limit),
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (err) {
        console.error('Get all payments error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

/**
 * Admin: Payment stats
 */
exports.getPaymentStats = async (req, res) => {
    try {
        const totalPayments = await Payment.countDocuments();
        const completedPayments = await Payment.countDocuments({ status: 'completed' });
        const pendingPayments = await Payment.countDocuments({ status: 'pending' });
        const failedPayments = await Payment.countDocuments({ status: 'failed' });

        // Total revenue from completed payments
        const revenueResult = await Payment.aggregate([
            { $match: { status: 'completed' } },
            { $group: { _id: null, totalRevenue: { $sum: '$amount' } } }
        ]);
        const totalRevenue = revenueResult.length > 0 ? revenueResult[0].totalRevenue : 0;

        res.json({
            totalPayments,
            completedPayments,
            pendingPayments,
            failedPayments,
            totalRevenue
        });
    } catch (err) {
        console.error('Get payment stats error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

/**
 * Webhook handler for PhonePe callbacks (optional - for server-to-server updates)
 */
exports.handleWebhook = async (req, res) => {
    try {
        // PhonePe sends webhook notifications for payment status changes
        // This is optional but recommended for production
        const { merchantOrderId, state, transactionId } = req.body;

        console.log('PhonePe Webhook received:', req.body);

        if (!merchantOrderId) {
            return res.status(400).json({ message: 'Invalid webhook payload' });
        }

        const payment = await Payment.findOne({ merchantOrderId });
        if (!payment) {
            return res.status(404).json({ message: 'Payment not found' });
        }

        // Update payment status
        if (state === 'COMPLETED') {
            payment.status = 'completed';
            payment.phonePeState = 'COMPLETED';

            // Update booking
            await Booking.findByIdAndUpdate(payment.booking, {
                paymentStatus: 'paid',
                status: 'confirmed'
            });

            // Send payment success email
            const booking = await Booking.findById(payment.booking).populate('user', 'name email');
            if (booking?.user?.email) {
                sendPaymentSuccessEmail(booking.user.email, {
                    userName: booking.user.name || 'Customer',
                    transactionId: transactionId || payment.merchantOrderId,
                    merchantOrderId: payment.merchantOrderId,
                    amount: payment.amount,
                    paymentMode: 'Online'
                }).catch(err => {
                    console.error('Failed to send payment success email (webhook):', err);
                });
            }
        } else if (state === 'FAILED') {
            payment.status = 'failed';
            payment.phonePeState = 'FAILED';

            // Send payment failed email
            const booking = await Booking.findById(payment.booking).populate('user', 'name email');
            if (booking?.user?.email) {
                sendPaymentFailedEmail(booking.user.email, {
                    userName: booking.user.name || 'Customer',
                    merchantOrderId: payment.merchantOrderId,
                    amount: payment.amount
                }).catch(err => {
                    console.error('Failed to send payment failed email (webhook):', err);
                });
            }
        }

        if (transactionId) {
            payment.paymentDetails = {
                ...payment.paymentDetails,
                transactionId
            };
        }

        payment.rawResponse = { ...payment.rawResponse, webhook: req.body };
        await payment.save();

        res.json({ success: true });
    } catch (err) {
        console.error('Webhook error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

/**
 * Retry payment for a booking (creates new payment for failed/expired payments)
 */
exports.retryPayment = async (req, res) => {
    try {
        const { bookingId } = req.body;

        if (!bookingId) {
            return res.status(400).json({ message: 'Booking ID is required' });
        }

        // Find the booking
        const booking = await Booking.findById(bookingId);
        if (!booking) {
            return res.status(404).json({ message: 'Booking not found' });
        }

        // Check if user owns this booking
        if (String(booking.user) !== String(req.user._id)) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        // Check if booking is already paid
        if (booking.paymentStatus === 'paid') {
            return res.status(400).json({ message: 'Booking is already paid' });
        }

        // Check if booking is cancelled
        if (booking.status === 'cancelled') {
            return res.status(400).json({ message: 'Cannot pay for cancelled booking' });
        }

        // Generate new merchant order ID
        const merchantOrderId = generateMerchantOrderId();
        const config = getPhonePeConfig();

        // Fetch access token
        let tokenResponse;
        try {
            tokenResponse = await fetchAccessToken();
        } catch (error) {
            console.error('Token fetch error:', error);
            return res.status(500).json({
                message: 'Failed to connect to payment gateway',
                error: error.message
            });
        }

        // Create new payment record
        const payment = await Payment.create({
            user: req.user._id,
            booking: bookingId,
            merchantOrderId,
            amount: booking.total,
            status: 'initiated'
        });

        // Update booking with new payment reference
        booking.payment = payment._id;
        booking.merchantOrderId = merchantOrderId;
        await booking.save();

        // Generate payment link from PhonePe
        try {
            const paymentUrl = `${config.paymentBaseUrl}/checkout/v2/pay`;
            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `O-Bearer ${tokenResponse.access_token}`,
            };

            const redirectUrl = `${config.frontendUrl}/payment-status?merchantOrderId=${merchantOrderId}`;

            const body = {
                merchantOrderId: merchantOrderId,
                amount: Math.round(booking.total * 100),
                paymentFlow: {
                    type: 'PG_CHECKOUT',
                    message: `Payment for WorkHive Booking`,
                    merchantUrls: {
                        redirectUrl: redirectUrl,
                    },
                },
            };

            const response = await fetch(paymentUrl, {
                method: 'POST',
                headers,
                body: JSON.stringify(body),
            });

            const paymentData = await response.json();

            if (!response.ok) {
                payment.status = 'failed';
                payment.errorDetails = {
                    code: paymentData.code || 'UNKNOWN',
                    message: paymentData.message || response.statusText
                };
                payment.rawResponse = paymentData;
                await payment.save();

                return res.status(500).json({
                    message: 'Failed to create payment',
                    error: paymentData.message || 'Payment gateway error'
                });
            }

            // Update payment record
            payment.phonePeOrderId = paymentData.orderId;
            payment.paymentLink = paymentData.redirectUrl;
            payment.phonePeState = paymentData.state;
            payment.status = 'pending';
            if (paymentData.expireAt) {
                payment.expireAt = new Date(paymentData.expireAt);
            }
            payment.rawResponse = paymentData;
            await payment.save();

            res.json({
                success: true,
                paymentLink: paymentData.redirectUrl,
                merchantOrderId,
                phonePeOrderId: paymentData.orderId,
                paymentId: payment._id,
                expireAt: paymentData.expireAt
            });

        } catch (error) {
            console.error('Payment creation error:', error);
            payment.status = 'failed';
            payment.errorDetails = {
                code: 'NETWORK_ERROR',
                message: error.message
            };
            await payment.save();

            return res.status(500).json({
                message: 'Failed to create payment',
                error: error.message
            });
        }

    } catch (err) {
        console.error('Retry payment error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

/**
 * Get payment history for a booking
 */
exports.getBookingPayments = async (req, res) => {
    try {
        const { bookingId } = req.params;

        // Find the booking
        const booking = await Booking.findById(bookingId);
        if (!booking) {
            return res.status(404).json({ message: 'Booking not found' });
        }

        // Check ownership or admin
        if (String(booking.user) !== String(req.user._id) && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized' });
        }

        // Get all payments for this booking
        const payments = await Payment.find({ booking: bookingId })
            .sort({ createdAt: -1 });

        res.json(payments);
    } catch (err) {
        console.error('Get booking payments error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};
