// models/Payment.js
const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
    // User who made the payment
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    // Associated booking
    booking: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Booking',
        required: true
    },

    // PhonePe specific fields
    merchantOrderId: {
        type: String,
        required: true,
        unique: true
    },
    phonePeOrderId: {
        type: String
    },

    // Payment details
    amount: {
        type: Number,
        required: true
    },
    currency: {
        type: String,
        default: 'INR'
    },

    // Payment status
    status: {
        type: String,
        enum: ['initiated', 'pending', 'completed', 'failed', 'refunded'],
        default: 'initiated'
    },

    // PhonePe payment state
    phonePeState: {
        type: String,
        enum: ['PENDING', 'COMPLETED', 'FAILED', null],
        default: null
    },

    // Payment link from PhonePe
    paymentLink: {
        type: String
    },

    // Expiry time for payment
    expireAt: {
        type: Date
    },

    // Payment details from PhonePe (for completed payments)
    paymentDetails: {
        paymentMode: String,
        transactionId: String,
        timestamp: Date,
        rail: {
            type: String
        },
        instrument: {
            type: String
        }
    },

    // Meta info from PhonePe
    metaInfo: {
        type: mongoose.Schema.Types.Mixed
    },

    // Error details if payment failed
    errorDetails: {
        code: String,
        message: String
    },

    // Raw response from PhonePe (for debugging)
    rawResponse: {
        type: mongoose.Schema.Types.Mixed
    }
}, { timestamps: true });

// Indexes for faster queries
paymentSchema.index({ merchantOrderId: 1 });
paymentSchema.index({ phonePeOrderId: 1 });
paymentSchema.index({ booking: 1 });
paymentSchema.index({ user: 1 });
paymentSchema.index({ status: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
