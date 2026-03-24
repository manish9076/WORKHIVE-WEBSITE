// src/pages/admin/AdminOrders.jsx
import React, { useState, useEffect } from "react";
import {
    ShoppingCart, Eye, X, MapPin, Phone, Calendar, Clock, User, UserPlus,
    Loader2, Star, CheckCircle, Package, CreditCard, Truck, IndianRupee,
    Mail, FileText, ChevronDown, ChevronUp, AlertCircle
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";

const API_BASE = import.meta.env.VITE_SERVER_ROUTE || "http://localhost:8800/";

export default function AdminOrders() {
    const { token } = useAuth();
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(false);
    const [bookingStatusFilter, setBookingStatusFilter] = useState("all");
    const [bookingPaymentFilter, setBookingPaymentFilter] = useState("all");
    const [selectedBooking, setSelectedBooking] = useState(null);
    const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);

    // Work Seeker Assignment
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [availableWorkSeekers, setAvailableWorkSeekers] = useState([]);
    const [assignLoading, setAssignLoading] = useState(false);
    const [selectedWorkSeeker, setSelectedWorkSeeker] = useState(null);
    const [bookingToAssign, setBookingToAssign] = useState(null);

    useEffect(() => {
        fetchBookings();
    }, []);

    const fetchBookings = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${API_BASE}api/bookings/admin/all?limit=100`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            setBookings(data.bookings || []);
        } catch (err) {
            toast.error("Failed to load orders");
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateBookingStatus = async (bookingId, field, value) => {
        try {
            const res = await fetch(`${API_BASE}api/bookings/admin/${bookingId}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ [field]: value })
            });
            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.message);
            }
            toast.success(`Order ${field === 'status' ? 'status' : 'payment status'} updated`);
            fetchBookings();
        } catch (err) {
            toast.error(err.message || "Failed to update order");
        }
    };

    const fetchAvailableWorkSeekers = async (bookingId) => {
        try {
            const res = await fetch(`${API_BASE}api/workseeker/booking/${bookingId}/available`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);
            setAvailableWorkSeekers(data);
        } catch (err) {
            toast.error("Failed to load available work seekers");
        }
    };

    const openAssignModal = async (booking) => {
        setBookingToAssign(booking);
        setSelectedWorkSeeker(null);
        setShowAssignModal(true);
        await fetchAvailableWorkSeekers(booking._id);
    };

    const handleAssignWorkSeeker = async () => {
        if (!selectedWorkSeeker || !bookingToAssign) return;

        setAssignLoading(true);
        try {
            const res = await fetch(`${API_BASE}api/workseeker/booking/${bookingToAssign._id}/assign`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ workSeekerId: selectedWorkSeeker })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);

            toast.success("Work seeker assigned successfully!");
            setShowAssignModal(false);
            setBookingToAssign(null);
            setSelectedWorkSeeker(null);
            fetchBookings();
        } catch (err) {
            toast.error(err.message || "Failed to assign work seeker");
        } finally {
            setAssignLoading(false);
        }
    };

    const getFilteredBookings = () => {
        return bookings.filter(booking => {
            const statusMatch = bookingStatusFilter === "all" || booking.status === bookingStatusFilter;
            const paymentMatch = bookingPaymentFilter === "all" || booking.paymentStatus === bookingPaymentFilter;
            return statusMatch && paymentMatch;
        });
    };

    const getStatusColor = (status) => {
        const colors = {
            pending: "bg-yellow-100 text-yellow-800",
            confirmed: "bg-blue-100 text-blue-800",
            "in-progress": "bg-purple-100 text-purple-800",
            completed: "bg-green-100 text-green-800",
            cancelled: "bg-red-100 text-red-800"
        };
        return colors[status] || "bg-gray-100 text-gray-800";
    };

    const getPaymentStatusColor = (status) => {
        const colors = {
            pending: "bg-orange-100 text-orange-800",
            paid: "bg-green-100 text-green-800",
            refunded: "bg-red-100 text-red-800"
        };
        return colors[status] || "bg-gray-100 text-gray-800";
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Manage Orders</h1>
                <div className="flex gap-4">
                    <select
                        value={bookingStatusFilter}
                        onChange={(e) => setBookingStatusFilter(e.target.value)}
                        className="px-3 py-2 border rounded-lg text-sm"
                    >
                        <option value="all">All Status</option>
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="in-progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                    </select>
                    <select
                        value={bookingPaymentFilter}
                        onChange={(e) => setBookingPaymentFilter(e.target.value)}
                        className="px-3 py-2 border rounded-lg text-sm"
                    >
                        <option value="all">All Payments</option>
                        <option value="pending">Pending</option>
                        <option value="paid">Paid</option>
                        <option value="refunded">Refunded</option>
                    </select>
                </div>
            </div>

            {/* Orders Stats Summary */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
                <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg text-center">
                    <p className="text-2xl font-bold text-yellow-700">{bookings.filter(b => b.status === "pending").length}</p>
                    <p className="text-sm text-yellow-600">Pending</p>
                </div>
                <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg text-center">
                    <p className="text-2xl font-bold text-blue-700">{bookings.filter(b => b.status === "confirmed").length}</p>
                    <p className="text-sm text-blue-600">Confirmed</p>
                </div>
                <div className="bg-purple-50 border border-purple-200 p-4 rounded-lg text-center">
                    <p className="text-2xl font-bold text-purple-700">{bookings.filter(b => b.status === "in-progress").length}</p>
                    <p className="text-sm text-purple-600">In Progress</p>
                </div>
                <div className="bg-green-50 border border-green-200 p-4 rounded-lg text-center">
                    <p className="text-2xl font-bold text-green-700">{bookings.filter(b => b.status === "completed").length}</p>
                    <p className="text-sm text-green-600">Completed</p>
                </div>
                <div className="bg-red-50 border border-red-200 p-4 rounded-lg text-center">
                    <p className="text-2xl font-bold text-red-700">{bookings.filter(b => b.status === "cancelled").length}</p>
                    <p className="text-sm text-red-600">Cancelled</p>
                </div>
            </div>

            {loading ? (
                <div className="flex justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-blue-500"></div>
                </div>
            ) : getFilteredBookings().length === 0 ? (
                <div className="bg-white rounded-xl shadow p-12 text-center text-gray-500">
                    <ShoppingCart className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                    <p>No orders found</p>
                </div>
            ) : (
                <div className="bg-white rounded-xl shadow overflow-hidden">
                    <table className="w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Order Info</th>
                                <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Services</th>
                                <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Schedule</th>
                                <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Status</th>
                                <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Assigned To</th>
                                <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Payment</th>
                                <th className="text-right px-6 py-4 text-sm font-medium text-gray-500">Total</th>
                                <th className="text-center px-6 py-4 text-sm font-medium text-gray-500">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {getFilteredBookings().map((booking) => (
                                <tr key={booking._id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4">
                                        <div>
                                            <span className="font-mono text-sm font-semibold text-blue-600">
                                                #{booking._id.slice(-8).toUpperCase()}
                                            </span>
                                            <p className="font-medium text-gray-800 mt-1">{booking.user?.name || "Unknown"}</p>
                                            <p className="text-xs text-gray-500">{booking.user?.email || ""}</p>
                                            <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                                                <Phone className="w-3 h-3" />
                                                {booking.phone || "N/A"}
                                            </p>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="max-w-xs">
                                            {booking.items?.slice(0, 2).map((item, idx) => (
                                                <div key={idx} className="text-sm mb-1">
                                                    <span className="font-medium text-gray-800">{item.serviceTitle || item.title}</span>
                                                    {item.subServiceName && (
                                                        <span className="text-gray-500 text-xs block">{item.subServiceName}</span>
                                                    )}
                                                </div>
                                            ))}
                                            {booking.items?.length > 2 && (
                                                <span className="text-xs text-blue-600">+{booking.items.length - 2} more</span>
                                            )}
                                            <p className="text-xs text-gray-400 mt-1">{booking.items?.length || 0} item(s)</p>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="text-sm">
                                            <div className="flex items-center gap-1 text-gray-700">
                                                <Calendar className="w-3 h-3" />
                                                {booking.scheduledDate ? new Date(booking.scheduledDate).toLocaleDateString('en-IN', {
                                                    day: 'numeric', month: 'short', year: 'numeric'
                                                }) : 'N/A'}
                                            </div>
                                            <div className="flex items-center gap-1 text-gray-500 mt-1">
                                                <Clock className="w-3 h-3" />
                                                {booking.scheduledTime || 'N/A'}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <select
                                            value={booking.status}
                                            onChange={(e) => handleUpdateBookingStatus(booking._id, "status", e.target.value)}
                                            className={`px-2 py-1 rounded text-xs font-medium border-0 cursor-pointer ${getStatusColor(booking.status)}`}
                                        >
                                            <option value="pending">Pending</option>
                                            <option value="confirmed">Confirmed</option>
                                            <option value="in-progress">In Progress</option>
                                            <option value="completed">Completed</option>
                                            <option value="cancelled">Cancelled</option>
                                        </select>
                                    </td>
                                    <td className="px-6 py-4">
                                        {booking.assignedTo ? (
                                            <div className="flex items-center gap-2">
                                                {booking.assignedTo.photo ? (
                                                    <img
                                                        src={booking.assignedTo.photo}
                                                        alt={booking.assignedTo.name}
                                                        className="w-8 h-8 rounded-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                                                        <User className="w-4 h-4 text-blue-600" />
                                                    </div>
                                                )}
                                                <div>
                                                    <p className="text-sm font-medium">{booking.assignedTo.name}</p>
                                                    <p className="text-xs text-gray-500">{booking.assignedTo.phone}</p>
                                                </div>
                                            </div>
                                        ) : booking.status !== "cancelled" ? (
                                            <button
                                                onClick={() => openAssignModal(booking)}
                                                className="flex items-center gap-1 px-2 py-1 text-xs bg-blue-50 text-blue-600 rounded hover:bg-blue-100 transition"
                                            >
                                                <UserPlus className="w-3 h-3" />
                                                Assign
                                            </button>
                                        ) : (
                                            <span className="text-gray-400 text-sm">-</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4">
                                        <select
                                            value={booking.paymentStatus}
                                            onChange={(e) => handleUpdateBookingStatus(booking._id, "paymentStatus", e.target.value)}
                                            className={`px-2 py-1 rounded text-xs font-medium border-0 cursor-pointer ${getPaymentStatusColor(booking.paymentStatus)}`}
                                        >
                                            <option value="pending">Pending</option>
                                            <option value="paid">Paid</option>
                                            <option value="refunded">Refunded</option>
                                        </select>
                                    </td>
                                    <td className="px-6 py-4 text-right font-semibold">
                                        Rs. {booking.total?.toFixed(2)}
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <button
                                            onClick={() => {
                                                setSelectedBooking(booking);
                                                setIsBookingModalOpen(true);
                                            }}
                                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                                            title="View Details"
                                        >
                                            <Eye className="w-4 h-4" />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Order Details Modal */}
            {isBookingModalOpen && selectedBooking && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
                        {/* Modal Header */}
                        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 rounded-t-2xl">
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="text-blue-100 text-sm">Order ID</p>
                                    <h2 className="text-2xl font-bold">
                                        #{selectedBooking._id.slice(-8).toUpperCase()}
                                    </h2>
                                    <p className="text-blue-100 text-sm mt-1">
                                        Placed on {new Date(selectedBooking.createdAt).toLocaleDateString('en-IN', {
                                            day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
                                        })}
                                    </p>
                                </div>
                                <button
                                    onClick={() => {
                                        setIsBookingModalOpen(false);
                                        setSelectedBooking(null);
                                    }}
                                    className="text-white/80 hover:text-white hover:bg-white/20 p-2 rounded-lg transition"
                                >
                                    <X className="w-6 h-6" />
                                </button>
                            </div>

                            {/* Status Badges */}
                            <div className="flex gap-3 mt-4">
                                <span className={`px-3 py-1 rounded-full text-sm font-medium ${selectedBooking.status === 'completed' ? 'bg-green-500 text-white' :
                                        selectedBooking.status === 'cancelled' ? 'bg-red-500 text-white' :
                                            selectedBooking.status === 'in-progress' ? 'bg-purple-500 text-white' :
                                                selectedBooking.status === 'confirmed' ? 'bg-blue-500 text-white' :
                                                    'bg-yellow-500 text-white'
                                    }`}>
                                    {selectedBooking.status?.charAt(0).toUpperCase() + selectedBooking.status?.slice(1)}
                                </span>
                                <span className={`px-3 py-1 rounded-full text-sm font-medium ${selectedBooking.paymentStatus === 'paid' ? 'bg-green-500 text-white' :
                                        selectedBooking.paymentStatus === 'refunded' ? 'bg-red-500 text-white' :
                                            'bg-orange-500 text-white'
                                    }`}>
                                    Payment: {selectedBooking.paymentStatus?.charAt(0).toUpperCase() + selectedBooking.paymentStatus?.slice(1)}
                                </span>
                            </div>
                        </div>

                        <div className="p-6 space-y-6">
                            {/* Status Controls */}
                            <div className="grid md:grid-cols-2 gap-4 p-4 bg-gray-50 rounded-xl">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Update Order Status</label>
                                    <select
                                        value={selectedBooking.status}
                                        onChange={(e) => {
                                            handleUpdateBookingStatus(selectedBooking._id, "status", e.target.value);
                                            setSelectedBooking({ ...selectedBooking, status: e.target.value });
                                        }}
                                        className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    >
                                        <option value="pending">🕐 Pending</option>
                                        <option value="confirmed">✅ Confirmed</option>
                                        <option value="in-progress">🔄 In Progress</option>
                                        <option value="completed">✔️ Completed</option>
                                        <option value="cancelled">❌ Cancelled</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Update Payment Status</label>
                                    <select
                                        value={selectedBooking.paymentStatus}
                                        onChange={(e) => {
                                            handleUpdateBookingStatus(selectedBooking._id, "paymentStatus", e.target.value);
                                            setSelectedBooking({ ...selectedBooking, paymentStatus: e.target.value });
                                        }}
                                        className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    >
                                        <option value="pending">🕐 Pending</option>
                                        <option value="paid">💰 Paid</option>
                                        <option value="refunded">↩️ Refunded</option>
                                    </select>
                                </div>
                            </div>

                            {/* Customer Information */}
                            <div className="bg-white border border-gray-200 rounded-xl p-5">
                                <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                                    <User className="w-5 h-5 text-blue-600" />
                                    Customer Information
                                </h3>
                                <div className="grid md:grid-cols-2 gap-4">
                                    <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                                        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                                            <User className="w-5 h-5 text-blue-600" />
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-500">Customer Name</p>
                                            <p className="font-medium text-gray-800">{selectedBooking.user?.name || "N/A"}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                                        <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                                            <Mail className="w-5 h-5 text-green-600" />
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-500">Email</p>
                                            <p className="font-medium text-gray-800">{selectedBooking.user?.email || "N/A"}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                                        <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                                            <Phone className="w-5 h-5 text-purple-600" />
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-500">Phone</p>
                                            <p className="font-medium text-gray-800">{selectedBooking.phone || "N/A"}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                                        <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center">
                                            <MapPin className="w-5 h-5 text-orange-600" />
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-500">Service Address</p>
                                            <p className="font-medium text-gray-800 text-sm">{selectedBooking.address || "N/A"}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Schedule Information */}
                            <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-100 rounded-xl p-5">
                                <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                                    <Calendar className="w-5 h-5 text-indigo-600" />
                                    Scheduled Service
                                </h3>
                                <div className="flex flex-wrap gap-6">
                                    <div className="flex items-center gap-3">
                                        <div className="w-12 h-12 rounded-lg bg-white shadow flex items-center justify-center">
                                            <Calendar className="w-6 h-6 text-indigo-600" />
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-500">Date</p>
                                            <p className="font-semibold text-gray-800">
                                                {selectedBooking.scheduledDate ? new Date(selectedBooking.scheduledDate).toLocaleDateString('en-IN', {
                                                    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
                                                }) : 'N/A'}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="w-12 h-12 rounded-lg bg-white shadow flex items-center justify-center">
                                            <Clock className="w-6 h-6 text-purple-600" />
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-500">Time Slot</p>
                                            <p className="font-semibold text-gray-800">{selectedBooking.scheduledTime || 'N/A'}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Ordered Services */}
                            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                                <div className="bg-gray-50 px-5 py-4 border-b">
                                    <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                                        <Package className="w-5 h-5 text-blue-600" />
                                        Ordered Services ({selectedBooking.items?.length || 0} items)
                                    </h3>
                                </div>
                                <div className="divide-y">
                                    {selectedBooking.items?.map((item, index) => (
                                        <div key={index} className="p-4 flex gap-4 hover:bg-gray-50 transition">
                                            <div className="w-20 h-20 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                                                {item.image ? (
                                                    <img
                                                        src={item.image}
                                                        alt={item.serviceTitle || item.title}
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center">
                                                        <Package className="w-8 h-8 text-gray-300" />
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h4 className="font-semibold text-gray-800">{item.serviceTitle || item.title || 'Service'}</h4>
                                                {item.subServiceName && (
                                                    <p className="text-sm text-blue-600 font-medium">{item.subServiceName}</p>
                                                )}
                                                {item.selectedOption && (
                                                    <p className="text-sm text-gray-500">{item.selectedOption}</p>
                                                )}
                                                <div className="flex items-center gap-4 mt-2 text-sm">
                                                    <span className="text-gray-500">Qty: <span className="font-medium text-gray-700">{item.quantity || 1}</span></span>
                                                    <span className="text-gray-500">Price: <span className="font-medium text-gray-700">₹{item.price}</span></span>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className="font-bold text-lg text-gray-800">₹{(item.price * (item.quantity || 1)).toFixed(2)}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* Order Summary */}
                                <div className="bg-gray-50 px-5 py-4 border-t">
                                    <div className="space-y-2">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-gray-600">Subtotal</span>
                                            <span className="font-medium">₹{selectedBooking.subtotal?.toFixed(2) || '0.00'}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-gray-600">Taxes & Fees</span>
                                            <span className="font-medium">₹{selectedBooking.taxes?.toFixed(2) || '0.00'}</span>
                                        </div>
                                        <div className="flex justify-between text-lg font-bold pt-3 border-t border-gray-200">
                                            <span className="text-gray-800">Total Amount</span>
                                            <span className="text-blue-600">₹{selectedBooking.total?.toFixed(2) || '0.00'}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Notes */}
                            {selectedBooking.notes && (
                                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-5">
                                    <h3 className="font-semibold text-yellow-800 mb-2 flex items-center gap-2">
                                        <FileText className="w-5 h-5" />
                                        Customer Notes
                                    </h3>
                                    <p className="text-gray-700">{selectedBooking.notes}</p>
                                </div>
                            )}

                            {/* Assigned Work Seeker */}
                            {selectedBooking.assignedTo ? (
                                <div className="bg-green-50 border border-green-200 rounded-xl p-5">
                                    <h3 className="font-semibold text-green-800 mb-4 flex items-center gap-2">
                                        <CheckCircle className="w-5 h-5" />
                                        Assigned Service Provider
                                    </h3>
                                    <div className="flex items-center gap-4">
                                        {selectedBooking.assignedTo.photo ? (
                                            <img
                                                src={selectedBooking.assignedTo.photo}
                                                alt={selectedBooking.assignedTo.name}
                                                className="w-16 h-16 rounded-full object-cover border-2 border-green-300"
                                            />
                                        ) : (
                                            <div className="w-16 h-16 rounded-full bg-green-200 flex items-center justify-center">
                                                <User className="w-8 h-8 text-green-600" />
                                            </div>
                                        )}
                                        <div className="flex-1">
                                            <p className="font-semibold text-gray-800 text-lg">{selectedBooking.assignedTo.name}</p>
                                            <p className="text-gray-600 flex items-center gap-1">
                                                <Phone className="w-4 h-4" />
                                                {selectedBooking.assignedTo.phone}
                                            </p>
                                            {selectedBooking.assignedTo.email && (
                                                <p className="text-gray-500 text-sm">{selectedBooking.assignedTo.email}</p>
                                            )}
                                            {selectedBooking.assignedTo.averageRating > 0 && (
                                                <div className="flex items-center gap-1 mt-1">
                                                    <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                                                    <span className="text-sm font-medium">{selectedBooking.assignedTo.averageRating.toFixed(1)}</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    {selectedBooking.assignedAt && (
                                        <p className="text-xs text-green-600 mt-3">
                                            Assigned on {new Date(selectedBooking.assignedAt).toLocaleString()}
                                        </p>
                                    )}
                                </div>
                            ) : selectedBooking.status !== "cancelled" && (
                                <button
                                    onClick={() => {
                                        setIsBookingModalOpen(false);
                                        openAssignModal(selectedBooking);
                                    }}
                                    className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition font-semibold shadow-lg"
                                >
                                    <UserPlus className="w-5 h-5" />
                                    Assign Service Provider
                                </button>
                            )}

                            {/* Completion Info */}
                            {selectedBooking.completedAt && (
                                <div className="bg-blue-50 border border-blue-200 rounded-xl p-5">
                                    <h3 className="font-semibold text-blue-800 mb-2 flex items-center gap-2">
                                        <CheckCircle className="w-5 h-5" />
                                        Completion Details
                                    </h3>
                                    <p className="text-sm text-gray-700">
                                        Completed on: {new Date(selectedBooking.completedAt).toLocaleString()}
                                    </p>
                                    {selectedBooking.workSeekerNotes && (
                                        <p className="text-sm text-gray-600 mt-2">
                                            <span className="font-medium">Work Notes:</span> {selectedBooking.workSeekerNotes}
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* Timeline */}
                            <div className="text-xs text-gray-400 pt-4 border-t border-gray-100">
                                <p>Created: {new Date(selectedBooking.createdAt).toLocaleString()}</p>
                                {selectedBooking.updatedAt !== selectedBooking.createdAt && (
                                    <p>Last Updated: {new Date(selectedBooking.updatedAt).toLocaleString()}</p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Work Seeker Assignment Modal */}
            {showAssignModal && bookingToAssign && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl w-full max-w-lg max-h-[80vh] overflow-hidden">
                        <div className="sticky top-0 bg-white border-b p-4 flex justify-between items-center">
                            <div>
                                <h2 className="text-lg font-semibold">Assign Work Seeker</h2>
                                <p className="text-sm text-gray-500">
                                    Order #{bookingToAssign._id.slice(-8).toUpperCase()}
                                </p>
                            </div>
                            <button
                                onClick={() => {
                                    setShowAssignModal(false);
                                    setBookingToAssign(null);
                                    setSelectedWorkSeeker(null);
                                }}
                                className="text-gray-500 hover:bg-gray-100 p-2 rounded-lg"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-4 overflow-y-auto max-h-[60vh]">
                            {availableWorkSeekers.length === 0 ? (
                                <div className="text-center py-8 text-gray-500">
                                    <User className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                                    <p>No verified work seekers available for this service</p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {availableWorkSeekers.map((ws) => (
                                        <div
                                            key={ws._id}
                                            onClick={() => setSelectedWorkSeeker(ws._id)}
                                            className={`p-4 border-2 rounded-lg cursor-pointer transition ${selectedWorkSeeker === ws._id
                                                ? "border-blue-500 bg-blue-50"
                                                : "border-gray-200 hover:border-gray-300"
                                                }`}
                                        >
                                            <div className="flex items-start gap-3">
                                                {ws.profilePhoto ? (
                                                    <img
                                                        src={ws.profilePhoto}
                                                        alt={ws.name}
                                                        className="w-12 h-12 rounded-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                                                        <User className="w-6 h-6 text-blue-600" />
                                                    </div>
                                                )}
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center justify-between">
                                                        <p className="font-medium truncate">{ws.name}</p>
                                                        {selectedWorkSeeker === ws._id && (
                                                            <CheckCircle className="w-5 h-5 text-blue-500 flex-shrink-0" />
                                                        )}
                                                    </div>
                                                    <p className="text-sm text-gray-500">{ws.phone}</p>
                                                    <div className="flex items-center gap-3 mt-1 text-sm">
                                                        <span className="flex items-center gap-1">
                                                            <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                                                            {ws.averageRating?.toFixed(1) || "N/A"}
                                                        </span>
                                                        <span className="text-gray-400">|</span>
                                                        <span>{ws.experience} yrs exp</span>
                                                        <span className="text-gray-400">|</span>
                                                        <span>{ws.completedJobs || 0} jobs</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {availableWorkSeekers.length > 0 && (
                            <div className="sticky bottom-0 bg-white border-t p-4">
                                <button
                                    onClick={handleAssignWorkSeeker}
                                    disabled={!selectedWorkSeeker || assignLoading}
                                    className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {assignLoading ? (
                                        <>
                                            <Loader2 className="w-5 h-5 animate-spin" />
                                            Assigning...
                                        </>
                                    ) : (
                                        <>
                                            <UserPlus className="w-5 h-5" />
                                            Assign Selected Work Seeker
                                        </>
                                    )}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
