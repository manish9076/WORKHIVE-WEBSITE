// src/pages/PaymentStatus.jsx

import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import {
    CheckCircle,
    XCircle,
    Clock,
    Loader2,
    Home,
    ShoppingBag,
    RefreshCw,
    AlertCircle,
    CreditCard
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

const API_BASE = import.meta.env.VITE_SERVER_ROUTE || "http://localhost:8800/";

export default function PaymentStatus() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { token, isAuthenticated } = useAuth();

    const [loading, setLoading] = useState(true);
    const [retrying, setRetrying] = useState(false);
    const [paymentStatus, setPaymentStatus] = useState(null);
    const [error, setError] = useState(null);
    const [retryCount, setRetryCount] = useState(0);

    const merchantOrderId = searchParams.get("merchantOrderId");

    useEffect(() => {
        if (!merchantOrderId) {
            setError("No order ID found");
            setLoading(false);
            return;
        }

        if (!isAuthenticated) {
            navigate("/loginuser");
            return;
        }

        checkPaymentStatus();
    }, [merchantOrderId, isAuthenticated, retryCount]);

    const checkPaymentStatus = async () => {
        try {
            setLoading(true);
            setError(null);

            const res = await fetch(`${API_BASE}api/payments/status/${merchantOrderId}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.message || "Failed to check payment status");
            }

            const data = await res.json();
            setPaymentStatus(data);

            // Clear pending booking data on successful payment
            if (data.payment?.status === "completed") {
                localStorage.removeItem("workhive_pending_booking");
                toast.success("Payment successful!");
            }

        } catch (err) {
            setError(err.message);
            toast.error(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleRefresh = () => {
        setRetryCount(prev => prev + 1);
    };

    const handleRetryPayment = async () => {
        if (!paymentStatus?.booking?._id) {
            toast.error("Booking information not found");
            return;
        }

        setRetrying(true);
        try {
            const res = await fetch(`${API_BASE}api/payments/retry`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ bookingId: paymentStatus.booking._id }),
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.message || "Failed to initiate payment");
            }

            const result = await res.json();

            if (result.success && result.paymentLink) {
                toast.success("Redirecting to payment...");
                window.location.href = result.paymentLink;
            } else {
                throw new Error("Failed to get payment link");
            }
        } catch (err) {
            toast.error(err.message);
        } finally {
            setRetrying(false);
        }
    };

    const getStatusDisplay = () => {
        if (!paymentStatus?.payment) return null;

        const status = paymentStatus.payment.status;

        switch (status) {
            case "completed":
                return {
                    icon: <CheckCircle className="w-20 h-20 text-green-500" />,
                    title: "Payment Successful!",
                    subtitle: "Your booking has been confirmed",
                    color: "green",
                    showOrderLink: true
                };
            case "failed":
                return {
                    icon: <XCircle className="w-20 h-20 text-red-500" />,
                    title: "Payment Failed",
                    subtitle: "Your payment could not be processed",
                    color: "red",
                    showRetry: true
                };
            case "pending":
                return {
                    icon: <Clock className="w-20 h-20 text-yellow-500" />,
                    title: "Payment Pending",
                    subtitle: "Your payment is being processed",
                    color: "yellow",
                    showRefresh: true
                };
            default:
                return {
                    icon: <AlertCircle className="w-20 h-20 text-gray-500" />,
                    title: "Unknown Status",
                    subtitle: "Please check your orders for the latest status",
                    color: "gray",
                    showOrderLink: true
                };
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 pt-20 flex items-center justify-center">
                <div className="text-center">
                    <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
                    <p className="text-gray-600">Checking payment status...</p>
                </div>
            </div>
        );
    }

    if (error && !paymentStatus) {
        return (
            <div className="min-h-screen bg-gray-50 pt-20">
                <div className="max-w-md mx-auto px-4 py-16 text-center">
                    <AlertCircle className="w-20 h-20 text-red-500 mx-auto mb-6" />
                    <h1 className="text-2xl font-bold text-gray-800 mb-4">Error</h1>
                    <p className="text-gray-600 mb-8">{error}</p>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center">
                        <button
                            onClick={handleRefresh}
                            className="inline-flex items-center justify-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition"
                        >
                            <RefreshCw className="w-5 h-5" />
                            Try Again
                        </button>
                        <Link
                            to="/dashboard"
                            className="inline-flex items-center justify-center gap-2 bg-gray-100 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-200 transition"
                        >
                            <ShoppingBag className="w-5 h-5" />
                            My Orders
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const statusDisplay = getStatusDisplay();

    return (
        <div className="min-h-screen bg-gray-50 pt-20">
            <div className="max-w-lg mx-auto px-4 py-16">
                <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
                    {/* Status Icon */}
                    <div className="mb-6">
                        {statusDisplay?.icon}
                    </div>

                    {/* Status Title */}
                    <h1 className="text-2xl font-bold text-gray-800 mb-2">
                        {statusDisplay?.title}
                    </h1>
                    <p className="text-gray-600 mb-6">
                        {statusDisplay?.subtitle}
                    </p>

                    {/* Payment Details */}
                    {paymentStatus?.payment && (
                        <div className="bg-gray-50 rounded-xl p-4 mb-6 text-left">
                            <h3 className="font-semibold text-gray-800 mb-3">Payment Details</h3>
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Order ID</span>
                                    <span className="font-medium">{paymentStatus.payment.merchantOrderId}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Amount</span>
                                    <span className="font-medium">₹{paymentStatus.payment.amount}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Status</span>
                                    <span className={`font-medium capitalize ${paymentStatus.payment.status === 'completed' ? 'text-green-600' :
                                        paymentStatus.payment.status === 'failed' ? 'text-red-600' :
                                            'text-yellow-600'
                                        }`}>
                                        {paymentStatus.payment.status}
                                    </span>
                                </div>
                                {paymentStatus.payment.paymentDetails?.transactionId && (
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">Transaction ID</span>
                                        <span className="font-medium">{paymentStatus.payment.paymentDetails.transactionId}</span>
                                    </div>
                                )}
                                {paymentStatus.payment.paymentDetails?.paymentMode && (
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">Payment Mode</span>
                                        <span className="font-medium">{paymentStatus.payment.paymentDetails.paymentMode}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Booking Details */}
                    {paymentStatus?.booking && (
                        <div className="bg-gray-50 rounded-xl p-4 mb-6 text-left">
                            <h3 className="font-semibold text-gray-800 mb-3">Booking Details</h3>
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Booking ID</span>
                                    <span className="font-medium">{paymentStatus.booking._id}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Booking Status</span>
                                    <span className={`font-medium capitalize ${paymentStatus.booking.status === 'confirmed' ? 'text-green-600' :
                                        paymentStatus.booking.status === 'pending' ? 'text-yellow-600' :
                                            'text-gray-600'
                                        }`}>
                                        {paymentStatus.booking.status}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Payment Status</span>
                                    <span className={`font-medium capitalize ${paymentStatus.booking.paymentStatus === 'paid' ? 'text-green-600' :
                                        'text-yellow-600'
                                        }`}>
                                        {paymentStatus.booking.paymentStatus}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex flex-col sm:flex-row gap-3">
                        {statusDisplay?.showRefresh && (
                            <button
                                onClick={handleRefresh}
                                className="flex-1 inline-flex items-center justify-center gap-2 bg-yellow-500 text-white px-6 py-3 rounded-lg hover:bg-yellow-600 transition"
                            >
                                <RefreshCw className="w-5 h-5" />
                                Refresh Status
                            </button>
                        )}

                        {statusDisplay?.showRetry && (
                            <button
                                onClick={handleRetryPayment}
                                disabled={retrying}
                                className="flex-1 inline-flex items-center justify-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
                            >
                                {retrying ? (
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                ) : (
                                    <CreditCard className="w-5 h-5" />
                                )}
                                {retrying ? "Processing..." : "Retry Payment"}
                            </button>
                        )}

                        {statusDisplay?.showOrderLink && (
                            <Link
                                to="/dashboard"
                                className="flex-1 inline-flex items-center justify-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition"
                            >
                                <ShoppingBag className="w-5 h-5" />
                                View My Orders
                            </Link>
                        )}

                        <Link
                            to="/"
                            className="flex-1 inline-flex items-center justify-center gap-2 bg-gray-100 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-200 transition"
                        >
                            <Home className="w-5 h-5" />
                            Go Home
                        </Link>
                    </div>
                </div>

                {/* Help Text */}
                <p className="text-center text-sm text-gray-500 mt-6">
                    Having issues? Contact our support team for assistance.
                </p>
            </div>
        </div>
    );
}
