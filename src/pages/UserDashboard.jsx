// src/pages/UserDashboard.jsx

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
    ShoppingBag,
    Clock,
    CheckCircle,
    XCircle,
    AlertCircle,
    Calendar,
    MapPin,
    Phone,
    ChevronDown,
    ChevronUp,
    User,
    Package,
    Star,
    MessageSquare,
    Loader2,
    X,
    CreditCard,
    History
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

const API_BASE = import.meta.env.VITE_SERVER_ROUTE || "http://localhost:8800/";

export default function UserDashboard() {
    const navigate = useNavigate();
    const { isAuthenticated, user, token } = useAuth();
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [expandedBooking, setExpandedBooking] = useState(null);
    const [filter, setFilter] = useState("all");
    const [reviewModal, setReviewModal] = useState({ show: false, booking: null });
    const [reviewForm, setReviewForm] = useState({ rating: 5, comment: "" });
    const [submittingReview, setSubmittingReview] = useState(false);
    const [paymentHistory, setPaymentHistory] = useState({});
    const [loadingPayments, setLoadingPayments] = useState({});
    const [retryingPayment, setRetryingPayment] = useState(null);

    useEffect(() => {
        if (!isAuthenticated) {
            navigate("/loginuser");
            return;
        }
        fetchBookings();
    }, [isAuthenticated, navigate]);

    const fetchBookings = async () => {
        try {
            const res = await fetch(`${API_BASE}api/bookings`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (!res.ok) throw new Error("Failed to fetch bookings");
            const data = await res.json();
            setBookings(data);
        } catch (err) {
            toast.error("Failed to load your orders");
        } finally {
            setLoading(false);
        }
    };

    const handleCancelBooking = async (bookingId) => {
        if (!window.confirm("Are you sure you want to cancel this booking?")) return;

        try {
            const res = await fetch(`${API_BASE}api/bookings/${bookingId}/cancel`, {
                method: "PUT",
                headers: { Authorization: `Bearer ${token}` }
            });
            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.message);
            }
            toast.success("Booking cancelled successfully");
            fetchBookings();
        } catch (err) {
            toast.error(err.message || "Failed to cancel booking");
        }
    };

    const fetchPaymentHistory = async (bookingId) => {
        if (paymentHistory[bookingId]) return; // Already fetched

        setLoadingPayments(prev => ({ ...prev, [bookingId]: true }));
        try {
            const res = await fetch(`${API_BASE}api/payments/booking/${bookingId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (!res.ok) throw new Error("Failed to fetch payment history");
            const data = await res.json();
            setPaymentHistory(prev => ({ ...prev, [bookingId]: data }));
        } catch (err) {
            console.error("Payment history error:", err);
        } finally {
            setLoadingPayments(prev => ({ ...prev, [bookingId]: false }));
        }
    };

    const handleRetryPayment = async (bookingId) => {
        setRetryingPayment(bookingId);
        try {
            const res = await fetch(`${API_BASE}api/payments/retry`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ bookingId })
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
            setRetryingPayment(null);
        }
    };

    // Fetch payment history when a booking is expanded
    useEffect(() => {
        if (expandedBooking) {
            fetchPaymentHistory(expandedBooking);
        }
    }, [expandedBooking]);

    const openReviewModal = (booking) => {
        setReviewForm({ rating: 5, comment: "" });
        setReviewModal({ show: true, booking });
    };

    const closeReviewModal = () => {
        setReviewModal({ show: false, booking: null });
        setReviewForm({ rating: 5, comment: "" });
    };

    const handleSubmitReview = async (e) => {
        e.preventDefault();
        if (!reviewModal.booking || !reviewModal.booking.assignedTo) return;

        setSubmittingReview(true);
        try {
            const res = await fetch(`${API_BASE}api/reviews/booking/${reviewModal.booking._id}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    rating: reviewForm.rating,
                    comment: reviewForm.comment
                })
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.message);
            }

            toast.success("Review submitted successfully!");
            closeReviewModal();
            fetchBookings(); // Refresh to update review status
        } catch (err) {
            toast.error(err.message || "Failed to submit review");
        } finally {
            setSubmittingReview(false);
        }
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case "pending":
                return <Clock className="w-5 h-5 text-yellow-500" />;
            case "confirmed":
                return <AlertCircle className="w-5 h-5 text-blue-500" />;
            case "in-progress":
                return <Package className="w-5 h-5 text-orange-500" />;
            case "completed":
                return <CheckCircle className="w-5 h-5 text-green-500" />;
            case "cancelled":
                return <XCircle className="w-5 h-5 text-red-500" />;
            default:
                return <Clock className="w-5 h-5 text-gray-500" />;
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case "pending":
                return "bg-yellow-100 text-yellow-700";
            case "confirmed":
                return "bg-blue-100 text-blue-700";
            case "in-progress":
                return "bg-orange-100 text-orange-700";
            case "completed":
                return "bg-green-100 text-green-700";
            case "cancelled":
                return "bg-red-100 text-red-700";
            default:
                return "bg-gray-100 text-gray-700";
        }
    };

    const filteredBookings = filter === "all"
        ? bookings
        : bookings.filter(b => b.status === filter);

    const stats = {
        total: bookings.length,
        pending: bookings.filter(b => b.status === "pending").length,
        completed: bookings.filter(b => b.status === "completed").length,
        cancelled: bookings.filter(b => b.status === "cancelled").length,
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 pt-20 flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 pt-20">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white py-8">
                <div className="max-w-6xl mx-auto px-6">
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
                            <User className="w-8 h-8" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold">Welcome, {user?.name || "User"}!</h1>
                            <p className="text-blue-100">Manage your service bookings</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-6xl mx-auto px-6 py-8">
                {/* Stats Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                    <div className="bg-white rounded-xl shadow p-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                                <ShoppingBag className="w-5 h-5 text-blue-600" />
                            </div>
                            <div>
                                <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
                                <p className="text-xs text-gray-500">Total Orders</p>
                            </div>
                        </div>
                    </div>
                    <div className="bg-white rounded-xl shadow p-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                                <Clock className="w-5 h-5 text-yellow-600" />
                            </div>
                            <div>
                                <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
                                <p className="text-xs text-gray-500">Pending</p>
                            </div>
                        </div>
                    </div>
                    <div className="bg-white rounded-xl shadow p-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                                <CheckCircle className="w-5 h-5 text-green-600" />
                            </div>
                            <div>
                                <p className="text-2xl font-bold text-green-600">{stats.completed}</p>
                                <p className="text-xs text-gray-500">Completed</p>
                            </div>
                        </div>
                    </div>
                    <div className="bg-white rounded-xl shadow p-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                                <XCircle className="w-5 h-5 text-red-600" />
                            </div>
                            <div>
                                <p className="text-2xl font-bold text-red-600">{stats.cancelled}</p>
                                <p className="text-xs text-gray-500">Cancelled</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Filter Tabs */}
                <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
                    {[
                        { value: "all", label: "All Orders" },
                        { value: "pending", label: "Pending" },
                        { value: "confirmed", label: "Confirmed" },
                        { value: "in-progress", label: "In Progress" },
                        { value: "completed", label: "Completed" },
                        { value: "cancelled", label: "Cancelled" },
                    ].map((tab) => (
                        <button
                            key={tab.value}
                            onClick={() => setFilter(tab.value)}
                            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition ${filter === tab.value
                                ? "bg-blue-600 text-white"
                                : "bg-white text-gray-600 hover:bg-gray-100"
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Bookings List */}
                {filteredBookings.length === 0 ? (
                    <div className="bg-white rounded-xl shadow p-12 text-center">
                        <ShoppingBag className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold text-gray-700 mb-2">No orders found</h3>
                        <p className="text-gray-500 mb-6">
                            {filter === "all"
                                ? "You haven't placed any orders yet."
                                : `No ${filter} orders found.`}
                        </p>
                        <button
                            onClick={() => navigate("/instant-services")}
                            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition"
                        >
                            Browse Services
                        </button>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {filteredBookings.map((booking) => (
                            <div key={booking._id} className="bg-white rounded-xl shadow overflow-hidden">
                                {/* Booking Header */}
                                <div
                                    className="p-4 cursor-pointer hover:bg-gray-50 transition"
                                    onClick={() => setExpandedBooking(expandedBooking === booking._id ? null : booking._id)}
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-4">
                                            {getStatusIcon(booking.status)}
                                            <div>
                                                <p className="font-semibold text-gray-800">
                                                    Order #{booking._id.slice(-8).toUpperCase()}
                                                </p>
                                                <p className="text-sm text-gray-500">
                                                    {new Date(booking.createdAt).toLocaleDateString("en-US", {
                                                        year: "numeric",
                                                        month: "short",
                                                        day: "numeric",
                                                        hour: "2-digit",
                                                        minute: "2-digit"
                                                    })}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(booking.status)}`}>
                                                {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                                            </span>
                                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${booking.paymentStatus === 'paid'
                                                ? 'bg-green-100 text-green-700'
                                                : 'bg-yellow-100 text-yellow-700'
                                                }`}>
                                                {booking.paymentStatus === 'paid' ? 'Paid' : 'Payment Pending'}
                                            </span>
                                            <span className="font-bold text-lg text-gray-800">₹{booking.total}</span>
                                            {expandedBooking === booking._id ? (
                                                <ChevronUp className="w-5 h-5 text-gray-400" />
                                            ) : (
                                                <ChevronDown className="w-5 h-5 text-gray-400" />
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Expanded Details */}
                                {expandedBooking === booking._id && (
                                    <div className="border-t bg-gray-50 p-4">
                                        {/* Service Items */}
                                        <div className="mb-4">
                                            <h4 className="text-sm font-semibold text-gray-700 mb-2">Services</h4>
                                            <div className="space-y-2">
                                                {booking.items.map((item, idx) => (
                                                    <div key={idx} className="flex justify-between items-center bg-white p-3 rounded-lg">
                                                        <div>
                                                            <p className="font-medium text-gray-800">{item.serviceTitle}</p>
                                                            <p className="text-sm text-gray-500">{item.subServiceName}</p>
                                                        </div>
                                                        <div className="text-right">
                                                            <p className="font-medium">₹{item.price} x {item.quantity}</p>
                                                            <p className="text-sm text-gray-500">₹{item.price * item.quantity}</p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Booking Details */}
                                        <div className="grid md:grid-cols-2 gap-4 mb-4">
                                            <div className="bg-white p-3 rounded-lg">
                                                <div className="flex items-center gap-2 text-gray-600 mb-1">
                                                    <Calendar className="w-4 h-4" />
                                                    <span className="text-sm font-medium">Scheduled</span>
                                                </div>
                                                <p className="text-gray-800">
                                                    {booking.scheduledDate} at {booking.scheduledTime}
                                                </p>
                                            </div>
                                            <div className="bg-white p-3 rounded-lg">
                                                <div className="flex items-center gap-2 text-gray-600 mb-1">
                                                    <Phone className="w-4 h-4" />
                                                    <span className="text-sm font-medium">Contact</span>
                                                </div>
                                                <p className="text-gray-800">{booking.phone}</p>
                                            </div>
                                            <div className="bg-white p-3 rounded-lg md:col-span-2">
                                                <div className="flex items-center gap-2 text-gray-600 mb-1">
                                                    <MapPin className="w-4 h-4" />
                                                    <span className="text-sm font-medium">Address</span>
                                                </div>
                                                <p className="text-gray-800">{booking.address}</p>
                                            </div>
                                        </div>

                                        {/* Assigned Worker */}
                                        {booking.assignedTo && (
                                            <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 p-4 rounded-lg mb-4">
                                                <h4 className="text-sm font-semibold text-green-800 mb-3 flex items-center gap-2">
                                                    <User className="w-4 h-4" />
                                                    Assigned Service Provider
                                                </h4>
                                                <div className="flex items-center gap-4">
                                                    {booking.assignedTo.photo ? (
                                                        <img
                                                            src={booking.assignedTo.photo}
                                                            alt={booking.assignedTo.name}
                                                            className="w-14 h-14 rounded-full object-cover border-2 border-green-300"
                                                        />
                                                    ) : (
                                                        <div className="w-14 h-14 bg-green-200 rounded-full flex items-center justify-center">
                                                            <User className="w-7 h-7 text-green-600" />
                                                        </div>
                                                    )}
                                                    <div className="flex-1">
                                                        <p className="font-semibold text-gray-800">{booking.assignedTo.name}</p>
                                                        <p className="text-sm text-gray-600 flex items-center gap-1">
                                                            <Phone className="w-3 h-3" />
                                                            {booking.assignedTo.phone}
                                                        </p>
                                                        {booking.assignedTo.averageRating > 0 && (
                                                            <div className="flex items-center gap-1 text-sm text-amber-600 mt-1">
                                                                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                                                                <span>{booking.assignedTo.averageRating.toFixed(1)}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {/* Price Breakdown */}
                                        <div className="bg-white p-3 rounded-lg mb-4">
                                            <div className="flex justify-between text-sm mb-1">
                                                <span className="text-gray-600">Subtotal</span>
                                                <span>₹{booking.subtotal}</span>
                                            </div>
                                            <div className="flex justify-between text-sm mb-1">
                                                <span className="text-gray-600">Taxes</span>
                                                <span>₹{booking.taxes}</span>
                                            </div>
                                            <div className="flex justify-between font-semibold pt-2 border-t">
                                                <span>Total</span>
                                                <span className="text-blue-600">₹{booking.total}</span>
                                            </div>
                                            <div className="flex justify-between text-sm mt-2 pt-2 border-t">
                                                <span className="text-gray-600">Payment Status</span>
                                                <span className={`font-medium ${booking.paymentStatus === 'paid'
                                                    ? 'text-green-600'
                                                    : 'text-yellow-600'
                                                    }`}>
                                                    {booking.paymentStatus === 'paid' ? '✓ Paid' : '⏳ Pending'}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Payment History */}
                                        <div className="bg-white p-3 rounded-lg mb-4">
                                            <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                                                <History className="w-4 h-4" />
                                                Payment History
                                            </h4>
                                            {loadingPayments[booking._id] ? (
                                                <div className="flex items-center justify-center py-4">
                                                    <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                                                </div>
                                            ) : paymentHistory[booking._id]?.length > 0 ? (
                                                <div className="space-y-2">
                                                    {paymentHistory[booking._id].map((payment, idx) => (
                                                        <div key={payment._id} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg text-sm">
                                                            <div className="flex items-center gap-2">
                                                                <CreditCard className="w-4 h-4 text-gray-400" />
                                                                <div>
                                                                    <p className="font-medium text-gray-700">
                                                                        {payment.merchantOrderId}
                                                                    </p>
                                                                    <p className="text-xs text-gray-500">
                                                                        {new Date(payment.createdAt).toLocaleDateString("en-US", {
                                                                            month: "short",
                                                                            day: "numeric",
                                                                            hour: "2-digit",
                                                                            minute: "2-digit"
                                                                        })}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                            <div className="text-right">
                                                                <p className="font-medium">₹{payment.amount}</p>
                                                                <span className={`text-xs px-2 py-0.5 rounded-full ${payment.status === 'completed' ? 'bg-green-100 text-green-700' :
                                                                    payment.status === 'failed' ? 'bg-red-100 text-red-700' :
                                                                        'bg-yellow-100 text-yellow-700'
                                                                    }`}>
                                                                    {payment.status}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <p className="text-sm text-gray-500 text-center py-2">No payment attempts yet</p>
                                            )}
                                        </div>

                                        {/* Actions */}
                                        <div className="flex gap-3 flex-wrap">
                                            {/* Retry Payment Button - show if not paid and not cancelled */}
                                            {booking.paymentStatus !== 'paid' && booking.status !== 'cancelled' && (
                                                <button
                                                    onClick={() => handleRetryPayment(booking._id)}
                                                    disabled={retryingPayment === booking._id}
                                                    className="flex-1 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition font-medium flex items-center justify-center gap-2"
                                                >
                                                    {retryingPayment === booking._id ? (
                                                        <Loader2 className="w-4 h-4 animate-spin" />
                                                    ) : (
                                                        <CreditCard className="w-4 h-4" />
                                                    )}
                                                    {retryingPayment === booking._id ? "Processing..." : "Pay Now"}
                                                </button>
                                            )}
                                            {(booking.status === "pending" || booking.status === "confirmed") && (
                                                <button
                                                    onClick={() => handleCancelBooking(booking._id)}
                                                    className="flex-1 py-2 border border-red-500 text-red-500 rounded-lg hover:bg-red-50 transition font-medium"
                                                >
                                                    Cancel Booking
                                                </button>
                                            )}
                                            {booking.status === "completed" && booking.assignedTo && !booking.hasReview && (
                                                <button
                                                    onClick={() => openReviewModal(booking)}
                                                    className="flex-1 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition font-medium flex items-center justify-center gap-2"
                                                >
                                                    <Star className="w-4 h-4" />
                                                    Rate Service Provider
                                                </button>
                                            )}
                                            {booking.status === "completed" && booking.hasReview && (
                                                <div className="flex-1 py-2 bg-green-100 text-green-700 rounded-lg font-medium flex items-center justify-center gap-2">
                                                    <CheckCircle className="w-4 h-4" />
                                                    Review Submitted
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Review Modal */}
            {reviewModal.show && reviewModal.booking && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-xl max-w-md w-full p-6">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xl font-bold text-gray-800">Rate Service Provider</h3>
                            <button onClick={closeReviewModal} className="text-gray-400 hover:text-gray-600">
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        {/* Worker Info */}
                        <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg mb-4">
                            {reviewModal.booking.assignedTo?.photo ? (
                                <img
                                    src={reviewModal.booking.assignedTo.photo}
                                    alt={reviewModal.booking.assignedTo.name}
                                    className="w-12 h-12 rounded-full object-cover"
                                />
                            ) : (
                                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                                    <User className="w-6 h-6 text-blue-600" />
                                </div>
                            )}
                            <div>
                                <p className="font-semibold text-gray-800">{reviewModal.booking.assignedTo?.name}</p>
                                <p className="text-sm text-gray-500">
                                    Order #{reviewModal.booking._id.slice(-8).toUpperCase()}
                                </p>
                            </div>
                        </div>

                        <form onSubmit={handleSubmitReview}>
                            {/* Star Rating */}
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Your Rating
                                </label>
                                <div className="flex gap-2">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <button
                                            key={star}
                                            type="button"
                                            onClick={() => setReviewForm({ ...reviewForm, rating: star })}
                                            className="focus:outline-none"
                                        >
                                            <Star
                                                className={`w-10 h-10 transition ${star <= reviewForm.rating
                                                    ? "fill-amber-400 text-amber-400"
                                                    : "text-gray-300"
                                                    }`}
                                            />
                                        </button>
                                    ))}
                                </div>
                                <p className="text-sm text-gray-500 mt-1">
                                    {reviewForm.rating === 1 && "Poor"}
                                    {reviewForm.rating === 2 && "Fair"}
                                    {reviewForm.rating === 3 && "Good"}
                                    {reviewForm.rating === 4 && "Very Good"}
                                    {reviewForm.rating === 5 && "Excellent"}
                                </p>
                            </div>

                            {/* Comment */}
                            <div className="mb-6">
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Your Review (Optional)
                                </label>
                                <textarea
                                    value={reviewForm.comment}
                                    onChange={(e) => {
                                        const value = e.target.value.slice(0, 500);
                                        setReviewForm({ ...reviewForm, comment: value });
                                    }}
                                    placeholder="Share your experience with this service provider..."
                                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                                    rows={4}
                                    maxLength={500}
                                />
                                <p className="text-xs text-gray-400 text-right mt-1">
                                    {reviewForm.comment?.length || 0}/500 characters
                                </p>
                            </div>

                            {/* Submit Button */}
                            <div className="flex gap-3">
                                <button
                                    type="button"
                                    onClick={closeReviewModal}
                                    className="flex-1 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition font-medium"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submittingReview}
                                    className="flex-1 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {submittingReview ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            Submitting...
                                        </>
                                    ) : (
                                        <>
                                            <MessageSquare className="w-4 h-4" />
                                            Submit Review
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
