import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";
import {
    Search,
    Filter,
    Eye,
    CheckCircle,
    XCircle,
    Trash2,
    Loader2,
    User,
    Phone,
    Mail,
    MapPin,
    Briefcase,
    Star,
    Calendar,
    FileText,
    X,
    Clock,
    Ban,
} from "lucide-react";

export default function AdminWorkSeekers() {
    const [workSeekers, setWorkSeekers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [selectedWorkSeeker, setSelectedWorkSeeker] = useState(null);
    const [selectedRecentJobs, setSelectedRecentJobs] = useState([]);
    const [selectedReviews, setSelectedReviews] = useState([]);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [actionLoading, setActionLoading] = useState(null);
    const [stats, setStats] = useState(null);

    const token = localStorage.getItem("token");

    useEffect(() => {
        fetchWorkSeekers();
    }, []);

    const fetchWorkSeekers = async () => {
        try {
            const res = await fetch("http://localhost:8800/api/workseeker/admin/all", {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);
            // API returns { workSeekers, stats, pagination }
            setWorkSeekers(data.workSeekers || []);
            if (data.stats) {
                setStats(data.stats);
            }
        } catch (error) {
            toast.error(error.message);
            setWorkSeekers([]);
        } finally {
            setLoading(false);
        }
    };

    const handleVerify = async (id, status) => {
        setActionLoading(id);
        try {
            let endpoint = `http://localhost:8800/api/workseeker/admin/${id}/`;
            if (status === "approved") {
                endpoint += "verify";
            } else if (status === "rejected") {
                endpoint += "reject";
            } else if (status === "suspended") {
                endpoint += "suspend";
            }

            const res = await fetch(endpoint, {
                method: "PUT",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ reason: "Admin action" }),
            }
            );
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);

            toast.success(`Work seeker ${status} successfully!`);
            fetchWorkSeekers();
            setShowDetailModal(false);
        } catch (error) {
            toast.error(error.message);
        } finally {
            setActionLoading(null);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this work seeker?")) {
            return;
        }

        setActionLoading(id);
        try {
            const res = await fetch(`http://localhost:8800/api/workseeker/admin/${id}`, {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);

            toast.success("Work seeker deleted successfully!");
            fetchWorkSeekers();
            setShowDetailModal(false);
        } catch (error) {
            toast.error(error.message);
        } finally {
            setActionLoading(null);
        }
    };

    const viewDetails = async (id) => {
        try {
            const res = await fetch(`http://localhost:8800/api/workseeker/admin/${id}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);
            // API returns { workSeeker, recentJobs, reviews }
            setSelectedWorkSeeker(data.workSeeker);
            setSelectedRecentJobs(data.recentJobs || []);
            setSelectedReviews(data.reviews || []);
            setShowDetailModal(true);
        } catch (error) {
            toast.error(error.message);
        }
    };

    const getStatusBadge = (status) => {
        const safeStatus = status || 'pending';
        const statusConfig = {
            pending: { color: "bg-yellow-100 text-yellow-700", icon: Clock },
            approved: { color: "bg-green-100 text-green-700", icon: CheckCircle },
            rejected: { color: "bg-red-100 text-red-700", icon: XCircle },
            suspended: { color: "bg-gray-100 text-gray-700", icon: Ban },
        };
        const config = statusConfig[safeStatus] || statusConfig.pending;
        const Icon = config.icon;
        return (
            <span
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${config.color}`}
            >
                <Icon size={12} />
                {safeStatus.charAt(0).toUpperCase() + safeStatus.slice(1)}
            </span>
        );
    };

    const filteredWorkSeekers = (workSeekers || []).filter((ws) => {
        const matchesSearch =
            (ws.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (ws.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (ws.phone || '').includes(searchTerm);
        const matchesStatus =
            statusFilter === "all" || ws.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="animate-spin text-blue-600" size={48} />
            </div>
        );
    }

    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-bold text-gray-800">Work Seekers</h1>
            </div>

            {/* Stats Cards */}
            {stats && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-100 rounded-lg">
                                <User className="text-blue-600" size={20} />
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">Total</p>
                                <p className="text-xl font-bold text-gray-800">{stats.total}</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-yellow-100 rounded-lg">
                                <Clock className="text-yellow-600" size={20} />
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">Pending</p>
                                <p className="text-xl font-bold text-gray-800">{stats.pending}</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-green-100 rounded-lg">
                                <CheckCircle className="text-green-600" size={20} />
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">Approved</p>
                                <p className="text-xl font-bold text-gray-800">{stats.approved}</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-red-100 rounded-lg">
                                <XCircle className="text-red-600" size={20} />
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">Rejected</p>
                                <p className="text-xl font-bold text-gray-800">{stats.rejected}</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Filters */}
            <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
                <div className="flex flex-col md:flex-row gap-4">
                    <div className="flex-1 relative">
                        <Search
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                            size={18}
                        />
                        <input
                            type="text"
                            placeholder="Search by name, email or phone..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400 focus:outline-none"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Filter size={18} className="text-gray-500" />
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-400 focus:outline-none"
                        >
                            <option value="all">All Status</option>
                            <option value="pending">Pending</option>
                            <option value="approved">Approved</option>
                            <option value="rejected">Rejected</option>
                            <option value="suspended">Suspended</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Work Seekers Table */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50 border-b border-gray-200">
                            <tr>
                                <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">
                                    Work Seeker
                                </th>
                                <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">
                                    Contact
                                </th>
                                <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">
                                    Experience
                                </th>
                                <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">
                                    Status
                                </th>
                                <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">
                                    Onboarded By
                                </th>
                                <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">
                                    Rating
                                </th>
                                <th className="text-left px-4 py-3 text-sm font-medium text-gray-600">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {filteredWorkSeekers.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                                        No work seekers found
                                    </td>
                                </tr>
                            ) : (
                                filteredWorkSeekers.map((ws) => (
                                    <tr key={ws._id} className="hover:bg-gray-50">
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                {ws.photo ? (
                                                    <img
                                                        src={ws.photo}
                                                        alt={ws.name}
                                                        className="w-10 h-10 rounded-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                                                        <User size={18} className="text-blue-600" />
                                                    </div>
                                                )}
                                                <div>
                                                    <p className="font-medium text-gray-800">{ws.name || 'N/A'}</p>
                                                    <p className="text-sm text-gray-500">
                                                        {ws.services?.length || ws.serviceNames?.length || 0} services
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <p className="text-sm text-gray-600">{ws.email || 'N/A'}</p>
                                            <p className="text-sm text-gray-500">{ws.phone || 'N/A'}</p>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="text-gray-700">{ws.experience || ws.experienceYears || 0} years</span>
                                        </td>
                                        <td className="px-4 py-3">
                                            {getStatusBadge(ws.status)}
                                        </td>
                                        <td className="px-4 py-3">
                                            {ws.onboardedBy ? (
                                                <span className="text-sm text-green-600 font-medium">
                                                    {ws.onboardedBy.name}
                                                </span>
                                            ) : (
                                                <span className="text-sm text-gray-400">Direct</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-1">
                                                <Star
                                                    size={14}
                                                    className="text-yellow-400 fill-yellow-400"
                                                />
                                                <span className="text-gray-700">
                                                    {ws.averageRating?.toFixed(1) || "N/A"}
                                                </span>
                                                <span className="text-gray-400 text-sm">
                                                    ({ws.totalReviews || 0})
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={() => viewDetails(ws._id)}
                                                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                                                    title="View Details"
                                                >
                                                    <Eye size={16} />
                                                </button>
                                                {ws.status === "pending" && (
                                                    <>
                                                        <button
                                                            onClick={() => handleVerify(ws._id, "approved")}
                                                            disabled={actionLoading === ws._id}
                                                            className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition disabled:opacity-50"
                                                            title="Approve"
                                                        >
                                                            {actionLoading === ws._id ? (
                                                                <Loader2 className="animate-spin" size={16} />
                                                            ) : (
                                                                <CheckCircle size={16} />
                                                            )}
                                                        </button>
                                                        <button
                                                            onClick={() => handleVerify(ws._id, "rejected")}
                                                            disabled={actionLoading === ws._id}
                                                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition disabled:opacity-50"
                                                            title="Reject"
                                                        >
                                                            <XCircle size={16} />
                                                        </button>
                                                    </>
                                                )}
                                                <button
                                                    onClick={() => handleDelete(ws._id)}
                                                    disabled={actionLoading === ws._id}
                                                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition disabled:opacity-50"
                                                    title="Delete"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Detail Modal */}
            {showDetailModal && selectedWorkSeeker && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
                            <h2 className="text-xl font-bold text-gray-800">
                                Work Seeker Details
                            </h2>
                            <button
                                onClick={() => setShowDetailModal(false)}
                                className="p-2 hover:bg-gray-100 rounded-lg transition"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-6">
                            {/* Profile Header */}
                            <div className="flex items-start gap-4 mb-6">
                                {selectedWorkSeeker.photo ? (
                                    <img
                                        src={selectedWorkSeeker.photo}
                                        alt={selectedWorkSeeker.name}
                                        className="w-20 h-20 rounded-full object-cover"
                                    />
                                ) : (
                                    <div className="w-20 h-20 rounded-full bg-blue-100 flex items-center justify-center">
                                        <User size={32} className="text-blue-600" />
                                    </div>
                                )}
                                <div className="flex-1">
                                    <h3 className="text-xl font-bold text-gray-800">
                                        {selectedWorkSeeker.name}
                                    </h3>
                                    <div className="mt-2">
                                        {getStatusBadge(selectedWorkSeeker.status)}
                                    </div>
                                </div>
                            </div>

                            {/* Contact Info */}
                            <div className="grid md:grid-cols-2 gap-4 mb-6">
                                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                                    <Mail className="text-gray-500" size={18} />
                                    <div>
                                        <p className="text-xs text-gray-500">Email</p>
                                        <p className="text-sm font-medium">{selectedWorkSeeker.email || 'N/A'}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                                    <Phone className="text-gray-500" size={18} />
                                    <div>
                                        <p className="text-xs text-gray-500">Phone</p>
                                        <p className="text-sm font-medium">{selectedWorkSeeker.phone || 'N/A'}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                                    <Briefcase className="text-gray-500" size={18} />
                                    <div>
                                        <p className="text-xs text-gray-500">Experience</p>
                                        <p className="text-sm font-medium">
                                            {selectedWorkSeeker.experience || selectedWorkSeeker.experienceYears || 0} years
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                                    <Calendar className="text-gray-500" size={18} />
                                    <div>
                                        <p className="text-xs text-gray-500">Joined</p>
                                        <p className="text-sm font-medium">
                                            {selectedWorkSeeker.createdAt
                                                ? new Date(selectedWorkSeeker.createdAt).toLocaleDateString()
                                                : 'N/A'}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Address */}
                            <div className="mb-6">
                                <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                                    <MapPin className="text-gray-500 mt-0.5" size={18} />
                                    <div>
                                        <p className="text-xs text-gray-500">Address</p>
                                        <p className="text-sm font-medium">{selectedWorkSeeker.address || selectedWorkSeeker.city || 'N/A'}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Services */}
                            <div className="mb-6">
                                <h4 className="font-medium text-gray-700 mb-2">Services</h4>
                                <div className="flex flex-wrap gap-2">
                                    {selectedWorkSeeker.services && selectedWorkSeeker.services.length > 0 ? (
                                        selectedWorkSeeker.services.map((service, idx) => (
                                            <span
                                                key={service._id || idx}
                                                className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm"
                                            >
                                                {service.title || service}
                                            </span>
                                        ))
                                    ) : selectedWorkSeeker.serviceNames && selectedWorkSeeker.serviceNames.length > 0 ? (
                                        selectedWorkSeeker.serviceNames.map((name, idx) => (
                                            <span
                                                key={idx}
                                                className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm"
                                            >
                                                {name}
                                            </span>
                                        ))
                                    ) : (
                                        <span className="text-gray-500 text-sm">No services selected</span>
                                    )}
                                </div>
                            </div>

                            {/* Skills */}
                            {selectedWorkSeeker.skills && selectedWorkSeeker.skills.length > 0 && (
                                <div className="mb-6">
                                    <h4 className="font-medium text-gray-700 mb-2">Skills</h4>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedWorkSeeker.skills.map((skill, idx) => (
                                            <span
                                                key={idx}
                                                className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm"
                                            >
                                                {skill}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Bio */}
                            {selectedWorkSeeker.bio && (
                                <div className="mb-6">
                                    <h4 className="font-medium text-gray-700 mb-2">About</h4>
                                    <p className="text-gray-600 text-sm bg-gray-50 p-3 rounded-lg">
                                        {selectedWorkSeeker.bio}
                                    </p>
                                </div>
                            )}

                            {/* Working Schedule */}
                            <div className="mb-6">
                                <h4 className="font-medium text-gray-700 mb-2">Working Schedule</h4>
                                <div className="bg-gray-50 p-3 rounded-lg">
                                    <p className="text-sm text-gray-600 mb-2">
                                        <span className="font-medium">Hours:</span>{" "}
                                        {selectedWorkSeeker.workingHours?.start || "09:00"} - {selectedWorkSeeker.workingHours?.end || "18:00"}
                                    </p>
                                    <p className="text-sm text-gray-600">
                                        <span className="font-medium">Days:</span>{" "}
                                        {selectedWorkSeeker.workingDays?.join(", ") || "Monday - Saturday"}
                                    </p>
                                </div>
                            </div>

                            {/* Resume */}
                            {selectedWorkSeeker.resume && (
                                <div className="mb-6">
                                    <h4 className="font-medium text-gray-700 mb-2">Resume</h4>
                                    <a
                                        href={selectedWorkSeeker.resume}
                                        download={`${selectedWorkSeeker.name || 'workseeker'}_resume`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition"
                                    >
                                        <FileText size={18} />
                                        View/Download Resume
                                    </a>
                                </div>
                            )}

                            {/* Stats */}
                            <div className="grid grid-cols-3 gap-4 mb-6">
                                <div className="text-center p-4 bg-blue-50 rounded-lg">
                                    <p className="text-2xl font-bold text-blue-600">
                                        {selectedWorkSeeker.completedJobs || 0}
                                    </p>
                                    <p className="text-sm text-gray-600">Completed Jobs</p>
                                </div>
                                <div className="text-center p-4 bg-yellow-50 rounded-lg">
                                    <p className="text-2xl font-bold text-yellow-600">
                                        {selectedWorkSeeker.averageRating > 0
                                            ? selectedWorkSeeker.averageRating.toFixed(1)
                                            : "N/A"}
                                    </p>
                                    <p className="text-sm text-gray-600">Rating</p>
                                </div>
                                <div className="text-center p-4 bg-purple-50 rounded-lg">
                                    <p className="text-2xl font-bold text-purple-600">
                                        {selectedWorkSeeker.totalReviews || 0}
                                    </p>
                                    <p className="text-sm text-gray-600">Reviews</p>
                                </div>
                            </div>

                            {/* Availability Status */}
                            <div className="mb-6">
                                <div className="flex items-center gap-2">
                                    <span className={`w-3 h-3 rounded-full ${selectedWorkSeeker.isAvailable ? 'bg-green-500' : 'bg-red-500'}`}></span>
                                    <span className="text-sm text-gray-700">
                                        {selectedWorkSeeker.isAvailable ? 'Available for work' : 'Not available'}
                                    </span>
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-200">
                                {selectedWorkSeeker.status === "pending" && (
                                    <>
                                        <button
                                            onClick={() =>
                                                handleVerify(selectedWorkSeeker._id, "approved")
                                            }
                                            disabled={actionLoading === selectedWorkSeeker._id}
                                            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                                        >
                                            {actionLoading === selectedWorkSeeker._id ? (
                                                <Loader2 className="animate-spin" size={16} />
                                            ) : (
                                                <CheckCircle size={16} />
                                            )}
                                            Approve
                                        </button>
                                        <button
                                            onClick={() =>
                                                handleVerify(selectedWorkSeeker._id, "rejected")
                                            }
                                            disabled={actionLoading === selectedWorkSeeker._id}
                                            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                                        >
                                            <XCircle size={16} />
                                            Reject
                                        </button>
                                    </>
                                )}
                                {selectedWorkSeeker.status === "approved" && (
                                    <button
                                        onClick={() =>
                                            handleVerify(selectedWorkSeeker._id, "suspended")
                                        }
                                        disabled={actionLoading === selectedWorkSeeker._id}
                                        className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50"
                                    >
                                        <Ban size={16} />
                                        Suspend
                                    </button>
                                )}
                                {selectedWorkSeeker.status === "suspended" && (
                                    <button
                                        onClick={() =>
                                            handleVerify(selectedWorkSeeker._id, "approved")
                                        }
                                        disabled={actionLoading === selectedWorkSeeker._id}
                                        className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                                    >
                                        <CheckCircle size={16} />
                                        Reactivate
                                    </button>
                                )}
                                <button
                                    onClick={() => handleDelete(selectedWorkSeeker._id)}
                                    disabled={actionLoading === selectedWorkSeeker._id}
                                    className="flex items-center gap-2 px-4 py-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 disabled:opacity-50"
                                >
                                    <Trash2 size={16} />
                                    Delete
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
