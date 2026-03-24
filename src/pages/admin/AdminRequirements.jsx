// src/pages/admin/AdminRequirements.jsx
import React, { useState, useEffect } from "react";
import {
    Search,
    Filter,
    Eye,
    CheckCircle,
    XCircle,
    Clock,
    Building2,
    Users,
    MapPin,
    IndianRupee,
    Calendar,
    AlertTriangle,
    ChevronDown,
    ChevronUp,
    X,
    Send,
    FileText,
    Phone,
    Mail,
    Briefcase,
    UserPlus
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";

const API_BASE = import.meta.env.VITE_SERVER_ROUTE || "http://localhost:8800/";

export default function AdminRequirements() {
    const { token } = useAuth();
    const [requirements, setRequirements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({});
    const [statusFilter, setStatusFilter] = useState("pending");
    const [urgencyFilter, setUrgencyFilter] = useState("all");
    const [searchTerm, setSearchTerm] = useState("");
    const [expandedReq, setExpandedReq] = useState(null);

    // Review modal
    const [reviewModal, setReviewModal] = useState(null);
    const [adminNotes, setAdminNotes] = useState("");
    const [rejectionReason, setRejectionReason] = useState("");
    const [reviewLoading, setReviewLoading] = useState(false);

    // Assign workers modal
    const [assignModal, setAssignModal] = useState(null);
    const [workSeekers, setWorkSeekers] = useState([]);
    const [workSeekersLoading, setWorkSeekersLoading] = useState(false);
    const [assigningId, setAssigningId] = useState(null);

    useEffect(() => {
        fetchRequirements();
    }, [statusFilter, urgencyFilter]);

    const fetchRequirements = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (statusFilter !== "all") params.append("status", statusFilter);
            if (urgencyFilter !== "all") params.append("urgency", urgencyFilter);

            const res = await fetch(`${API_BASE}api/requirements?${params}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            if (res.ok) {
                setRequirements(data.requirements || []);
                setStats(data.stats || {});
            }
        } catch (err) {
            toast.error("Failed to load requirements");
        } finally {
            setLoading(false);
        }
    };

    // Start review - changes status from pending to under-review
    const handleStartReview = async (req) => {
        try {
            const res = await fetch(`${API_BASE}api/requirements/${req._id}/review`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ action: "review" })
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.message);

            toast.success("Requirement marked as under review");
            fetchRequirements();
        } catch (err) {
            toast.error(err.message || "Failed to start review");
        }
    };

    const handleReview = async (action) => {
        if (action === "reject" && !rejectionReason.trim()) {
            toast.error("Please provide a rejection reason");
            return;
        }

        setReviewLoading(true);
        try {
            const res = await fetch(`${API_BASE}api/requirements/${reviewModal._id}/review`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    action,
                    adminNotes: adminNotes.trim() || undefined,
                    rejectionReason: action === "reject" ? rejectionReason : undefined
                })
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.message);

            toast.success(data.message);
            setReviewModal(null);
            setAdminNotes("");
            setRejectionReason("");
            fetchRequirements();
        } catch (err) {
            toast.error(err.message || "Failed to review requirement");
        } finally {
            setReviewLoading(false);
        }
    };

    // Fetch work seekers for assignment
    const fetchWorkSeekers = async (requirement) => {
        setWorkSeekersLoading(true);
        try {
            const res = await fetch(`${API_BASE}api/workseeker/admin/all`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            if (res.ok) {
                // Filter out already assigned work seekers
                const assignedIds = requirement.assignedWorkers?.map(w => w.workSeeker?._id || w.workSeeker) || [];
                const available = (data.workSeekers || data).filter(
                    ws => !assignedIds.includes(ws._id)
                );
                setWorkSeekers(available);
            }
        } catch (err) {
            toast.error("Failed to load work seekers");
        } finally {
            setWorkSeekersLoading(false);
        }
    };

    const openAssignModal = (requirement) => {
        setAssignModal(requirement);
        fetchWorkSeekers(requirement);
    };

    const handleAssignWorker = async (workSeekerId) => {
        setAssigningId(workSeekerId);
        try {
            const res = await fetch(`${API_BASE}api/requirements/${assignModal._id}/assign`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ workSeekerId })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);

            toast.success("Worker assigned successfully");

            // Refresh the requirements list
            fetchRequirements();

            // Update the modal with fresh data
            if (data.requirement) {
                setAssignModal(data.requirement);
                fetchWorkSeekers(data.requirement);
            } else {
                setAssignModal(null);
            }
        } catch (err) {
            toast.error(err.message || "Failed to assign worker");
        } finally {
            setAssigningId(null);
        }
    };

    const getStatusColor = (status) => {
        const colors = {
            draft: "bg-gray-100 text-gray-700",
            pending: "bg-yellow-100 text-yellow-700",
            "under-review": "bg-blue-100 text-blue-700",
            approved: "bg-green-100 text-green-700",
            rejected: "bg-red-100 text-red-700",
            fulfilled: "bg-purple-100 text-purple-700",
            cancelled: "bg-gray-200 text-gray-600"
        };
        return colors[status] || "bg-gray-100 text-gray-700";
    };

    const getUrgencyColor = (urgency) => {
        const colors = {
            low: "bg-green-100 text-green-700",
            medium: "bg-yellow-100 text-yellow-700",
            high: "bg-orange-100 text-orange-700",
            urgent: "bg-red-100 text-red-700"
        };
        return colors[urgency] || "bg-gray-100 text-gray-700";
    };

    const filteredRequirements = requirements.filter(req =>
        req.companyName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.serviceType?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.workLocation?.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.submittedBy?.name?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const StatCard = ({ label, value, color, active, onClick }) => (
        <button
            onClick={onClick}
            className={`p-4 rounded-xl text-left transition ${active ? 'ring-2 ring-blue-500 shadow-md' : 'hover:shadow-md'} ${color}`}
        >
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-sm opacity-80">{label}</p>
        </button>
    );

    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">Requirements</h1>
                    <p className="text-gray-500">Review and manage worker requirements from agents</p>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
                <StatCard
                    label="Pending"
                    value={stats.pending || 0}
                    color="bg-yellow-50"
                    active={statusFilter === "pending"}
                    onClick={() => setStatusFilter("pending")}
                />
                <StatCard
                    label="Under Review"
                    value={stats["under-review"] || 0}
                    color="bg-blue-50"
                    active={statusFilter === "under-review"}
                    onClick={() => setStatusFilter("under-review")}
                />
                <StatCard
                    label="Approved"
                    value={stats.approved || 0}
                    color="bg-green-50"
                    active={statusFilter === "approved"}
                    onClick={() => setStatusFilter("approved")}
                />
                <StatCard
                    label="Rejected"
                    value={stats.rejected || 0}
                    color="bg-red-50"
                    active={statusFilter === "rejected"}
                    onClick={() => setStatusFilter("rejected")}
                />
                <StatCard
                    label="Fulfilled"
                    value={stats.fulfilled || 0}
                    color="bg-purple-50"
                    active={statusFilter === "fulfilled"}
                    onClick={() => setStatusFilter("fulfilled")}
                />
            </div>

            {/* Filters */}
            <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
                <div className="flex flex-col md:flex-row gap-4">
                    <div className="flex-1 relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                        <input
                            type="text"
                            placeholder="Search by company, service type, city, agent..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                    </div>
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="all">All Status</option>
                        <option value="pending">Pending</option>
                        <option value="under-review">Under Review</option>
                        <option value="approved">Approved</option>
                        <option value="rejected">Rejected</option>
                        <option value="fulfilled">Fulfilled</option>
                    </select>
                    <select
                        value={urgencyFilter}
                        onChange={(e) => setUrgencyFilter(e.target.value)}
                        className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="all">All Urgency</option>
                        <option value="urgent">🔴 Urgent</option>
                        <option value="high">🟠 High</option>
                        <option value="medium">🟡 Medium</option>
                        <option value="low">🟢 Low</option>
                    </select>
                </div>
            </div>

            {/* Requirements List */}
            {loading ? (
                <div className="flex justify-center py-12">
                    <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-blue-500"></div>
                </div>
            ) : filteredRequirements.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                    <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-700 mb-2">No requirements found</h3>
                    <p className="text-gray-500">
                        {searchTerm || statusFilter !== "all" || urgencyFilter !== "all"
                            ? "Try adjusting your filters"
                            : "No requirements have been submitted yet"}
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {filteredRequirements.map((req) => (
                        <div key={req._id} className="bg-white rounded-xl shadow-sm overflow-hidden">
                            {/* Header */}
                            <div
                                className="p-4 md:p-6 cursor-pointer hover:bg-gray-50"
                                onClick={() => setExpandedReq(expandedReq === req._id ? null : req._id)}
                            >
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                    <div className="flex items-start gap-4">
                                        <div className="p-3 bg-blue-100 rounded-lg">
                                            <Building2 className="w-6 h-6 text-blue-600" />
                                        </div>
                                        <div>
                                            <h3 className="font-semibold text-gray-800 text-lg">{req.companyName}</h3>
                                            <p className="text-sm text-gray-500">
                                                {req.serviceType} • {req.numberOfWorkers} workers needed
                                            </p>
                                            <div className="flex flex-wrap gap-2 mt-2">
                                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(req.status)}`}>
                                                    {req.status.replace("-", " ")}
                                                </span>
                                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getUrgencyColor(req.urgency)}`}>
                                                    {req.urgency}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <div className="text-right hidden md:block">
                                            <p className="font-semibold text-gray-800">₹{req.salaryOffered?.toLocaleString()}</p>
                                            <p className="text-sm text-gray-500">per {req.salaryType}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-sm text-gray-500">{req.workLocation?.city}</p>
                                            <p className="text-xs text-gray-400">
                                                {new Date(req.createdAt).toLocaleDateString()}
                                            </p>
                                        </div>
                                        {expandedReq === req._id ? (
                                            <ChevronUp className="w-5 h-5 text-gray-400" />
                                        ) : (
                                            <ChevronDown className="w-5 h-5 text-gray-400" />
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Expanded Details */}
                            {expandedReq === req._id && (
                                <div className="border-t bg-gray-50 p-4 md:p-6">
                                    <div className="grid md:grid-cols-3 gap-6">
                                        {/* Contact Info */}
                                        <div>
                                            <h4 className="font-medium text-gray-700 mb-3">Contact Details</h4>
                                            <div className="space-y-2 text-sm">
                                                <p className="flex items-center gap-2">
                                                    <Users className="w-4 h-4 text-gray-400" />
                                                    {req.contactPerson}
                                                </p>
                                                <p className="flex items-center gap-2">
                                                    <Phone className="w-4 h-4 text-gray-400" />
                                                    +91 {req.contactPhone}
                                                </p>
                                                {req.contactEmail && (
                                                    <p className="flex items-center gap-2">
                                                        <Mail className="w-4 h-4 text-gray-400" />
                                                        {req.contactEmail}
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        {/* Work Details */}
                                        <div>
                                            <h4 className="font-medium text-gray-700 mb-3">Work Details</h4>
                                            <div className="space-y-2 text-sm">
                                                <p><span className="text-gray-500">Type:</span> {req.workType}</p>
                                                <p><span className="text-gray-500">Hours:</span> {req.workingHoursPerDay} hrs/day</p>
                                                <p><span className="text-gray-500">Days:</span> {req.workingDays}</p>
                                                {req.shiftTiming && (
                                                    <p><span className="text-gray-500">Shift:</span> {req.shiftTiming}</p>
                                                )}
                                                {req.experienceRequired && (
                                                    <p><span className="text-gray-500">Experience:</span> {req.experienceRequired}</p>
                                                )}
                                                <p><span className="text-gray-500">Gender:</span> {req.gender}</p>
                                            </div>
                                        </div>

                                        {/* Location */}
                                        <div>
                                            <h4 className="font-medium text-gray-700 mb-3">Location</h4>
                                            <div className="text-sm">
                                                <p>{req.workLocation?.address}</p>
                                                <p>{req.workLocation?.city}, {req.workLocation?.state}</p>
                                                {req.workLocation?.pincode && <p>PIN: {req.workLocation.pincode}</p>}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Description */}
                                    {req.description && (
                                        <div className="mt-4">
                                            <h4 className="font-medium text-gray-700 mb-2">Description</h4>
                                            <p className="text-sm text-gray-600">{req.description}</p>
                                        </div>
                                    )}

                                    {/* Special Requirements */}
                                    {req.specialRequirements && (
                                        <div className="mt-4">
                                            <h4 className="font-medium text-gray-700 mb-2">Special Requirements</h4>
                                            <p className="text-sm text-gray-600">{req.specialRequirements}</p>
                                        </div>
                                    )}

                                    {/* Additional Benefits */}
                                    {req.additionalBenefits && (
                                        <div className="mt-4">
                                            <h4 className="font-medium text-gray-700 mb-2">Benefits</h4>
                                            <p className="text-sm text-gray-600">{req.additionalBenefits}</p>
                                        </div>
                                    )}

                                    {/* Agent Info */}
                                    <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                                        <p className="text-sm text-blue-700">
                                            <strong>Submitted by:</strong> {req.submittedBy?.name} ({req.submittedBy?.email})
                                        </p>
                                    </div>

                                    {/* Admin Notes (if any) */}
                                    {req.adminNotes && (
                                        <div className="mt-3 p-3 bg-gray-100 rounded-lg">
                                            <p className="text-sm text-gray-700">
                                                <strong>Admin Notes:</strong> {req.adminNotes}
                                            </p>
                                        </div>
                                    )}

                                    {/* Rejection Reason */}
                                    {req.rejectionReason && (
                                        <div className="mt-3 p-3 bg-red-50 rounded-lg">
                                            <p className="text-sm text-red-700">
                                                <strong>Rejection Reason:</strong> {req.rejectionReason}
                                            </p>
                                        </div>
                                    )}

                                    {/* Action Buttons */}
                                    {["pending", "under-review"].includes(req.status) && (
                                        <div className="flex gap-3 mt-6 pt-4 border-t">
                                            {req.status === "pending" && (
                                                <button
                                                    onClick={() => handleStartReview(req)}
                                                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                                                >
                                                    <Eye className="w-4 h-4" />
                                                    Start Review
                                                </button>
                                            )}
                                            <button
                                                onClick={() => setReviewModal(req)}
                                                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                                            >
                                                <CheckCircle className="w-4 h-4" />
                                                Approve
                                            </button>
                                            <button
                                                onClick={() => setReviewModal({ ...req, action: "reject" })}
                                                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                                            >
                                                <XCircle className="w-4 h-4" />
                                                Reject
                                            </button>
                                        </div>
                                    )}

                                    {/* Assign Workers (for approved) */}
                                    {req.status === "approved" && (
                                        <div className="flex gap-3 mt-6 pt-4 border-t">
                                            <button
                                                onClick={() => openAssignModal(req)}
                                                className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                                            >
                                                <UserPlus className="w-4 h-4" />
                                                Assign Workers ({req.assignedWorkers?.length || 0}/{req.numberOfWorkers})
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* Review Modal */}
            {reviewModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl w-full max-w-md">
                        <div className="p-4 border-b flex items-center justify-between">
                            <h2 className="text-lg font-semibold">
                                {reviewModal.action === "reject" ? "Reject Requirement" : "Approve Requirement"}
                            </h2>
                            <button
                                onClick={() => {
                                    setReviewModal(null);
                                    setAdminNotes("");
                                    setRejectionReason("");
                                }}
                                className="p-1 hover:bg-gray-100 rounded"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-4 space-y-4">
                            <div className="p-3 bg-gray-50 rounded-lg">
                                <p className="font-medium">{reviewModal.companyName}</p>
                                <p className="text-sm text-gray-500">
                                    {reviewModal.serviceType} • {reviewModal.numberOfWorkers} workers
                                </p>
                            </div>

                            {reviewModal.action === "reject" && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Rejection Reason <span className="text-red-500">*</span>
                                    </label>
                                    <textarea
                                        value={rejectionReason}
                                        onChange={(e) => setRejectionReason(e.target.value)}
                                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-red-500"
                                        rows={3}
                                        placeholder="Explain why this requirement is being rejected..."
                                    />
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Admin Notes (Optional)
                                </label>
                                <textarea
                                    value={adminNotes}
                                    onChange={(e) => setAdminNotes(e.target.value)}
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                                    rows={2}
                                    placeholder="Add any internal notes..."
                                />
                            </div>
                        </div>
                        <div className="p-4 border-t flex gap-3">
                            <button
                                onClick={() => {
                                    setReviewModal(null);
                                    setAdminNotes("");
                                    setRejectionReason("");
                                }}
                                className="flex-1 px-4 py-2 border rounded-lg hover:bg-gray-50"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => handleReview(reviewModal.action === "reject" ? "reject" : "approve")}
                                disabled={reviewLoading}
                                className={`flex-1 px-4 py-2 text-white rounded-lg disabled:opacity-50 ${reviewModal.action === "reject"
                                    ? "bg-red-600 hover:bg-red-700"
                                    : "bg-green-600 hover:bg-green-700"
                                    }`}
                            >
                                {reviewLoading ? "Processing..." : reviewModal.action === "reject" ? "Reject" : "Approve"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Assign Workers Modal */}
            {assignModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl w-full max-w-lg max-h-[80vh] flex flex-col">
                        <div className="p-4 border-b flex items-center justify-between">
                            <div>
                                <h2 className="text-lg font-semibold">Assign Workers</h2>
                                <p className="text-sm text-gray-500">
                                    {assignModal.companyName} - {assignModal.assignedWorkers?.length || 0}/{assignModal.numberOfWorkers} assigned
                                </p>
                            </div>
                            <button
                                onClick={() => setAssignModal(null)}
                                className="p-1 hover:bg-gray-100 rounded"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Already Assigned */}
                        {assignModal.assignedWorkers?.length > 0 && (
                            <div className="p-4 border-b bg-green-50">
                                <h3 className="text-sm font-medium text-green-800 mb-2">Already Assigned</h3>
                                <div className="space-y-2">
                                    {assignModal.assignedWorkers.map((aw, idx) => (
                                        <div key={idx} className="flex items-center gap-2 text-sm text-green-700">
                                            <CheckCircle className="w-4 h-4" />
                                            <span>{aw.workSeeker?.fullName || "Worker"}</span>
                                            <span className="text-green-600">({aw.workSeeker?.phone || "N/A"})</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Available Work Seekers */}
                        <div className="flex-1 overflow-y-auto p-4">
                            {workSeekersLoading ? (
                                <div className="flex justify-center py-8">
                                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500"></div>
                                </div>
                            ) : workSeekers.length === 0 ? (
                                <div className="text-center py-8 text-gray-500">
                                    <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
                                    <p>No available work seekers found</p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <h3 className="text-sm font-medium text-gray-700">Available Work Seekers</h3>
                                    {workSeekers.map((ws) => (
                                        <div
                                            key={ws._id}
                                            className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100"
                                        >
                                            <div>
                                                <p className="font-medium">{ws.fullName}</p>
                                                <div className="flex items-center gap-3 text-sm text-gray-500">
                                                    <span className="flex items-center gap-1">
                                                        <Phone className="w-3 h-3" />
                                                        {ws.phone}
                                                    </span>
                                                    {ws.skills?.length > 0 && (
                                                        <span className="flex items-center gap-1">
                                                            <Briefcase className="w-3 h-3" />
                                                            {ws.skills.slice(0, 2).join(", ")}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => handleAssignWorker(ws._id)}
                                                disabled={assigningId === ws._id}
                                                className="px-3 py-1.5 bg-purple-600 text-white text-sm rounded-lg hover:bg-purple-700 disabled:opacity-50"
                                            >
                                                {assigningId === ws._id ? "Assigning..." : "Assign"}
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="p-4 border-t">
                            <button
                                onClick={() => setAssignModal(null)}
                                className="w-full px-4 py-2 border rounded-lg hover:bg-gray-50"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
