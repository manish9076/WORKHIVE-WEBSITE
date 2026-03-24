// src/pages/agent/RequirementDetail.jsx
import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
    ArrowLeft,
    Building2,
    Users,
    Phone,
    Mail,
    MapPin,
    Calendar,
    Clock,
    IndianRupee,
    Briefcase,
    Edit2,
    Send,
    X,
    AlertCircle,
    CheckCircle,
    FileText,
    User,
    Info
} from "lucide-react";
import toast from "react-hot-toast";

const API_BASE = import.meta.env.VITE_SERVER_ROUTE || "http://localhost:8800/";

export default function RequirementDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { token, user } = useAuth();

    const [requirement, setRequirement] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        fetchRequirement();
    }, [id]);

    const fetchRequirement = async () => {
        try {
            const res = await fetch(`${API_BASE}api/requirements/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            if (res.ok) {
                setRequirement(data.requirement);
            } else {
                toast.error(data.message || "Failed to load requirement");
                navigate("/agent/dashboard");
            }
        } catch (err) {
            toast.error("Failed to load requirement");
            navigate("/agent/dashboard");
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async () => {
        if (!window.confirm("Are you sure you want to submit this requirement for review? You won't be able to edit it after submission.")) {
            return;
        }

        setSubmitting(true);
        try {
            const res = await fetch(`${API_BASE}api/requirements/${id}/submit`, {
                method: "PATCH",
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            if (res.ok) {
                toast.success("Requirement submitted for review!");
                fetchRequirement();
            } else {
                throw new Error(data.message);
            }
        } catch (err) {
            toast.error(err.message || "Failed to submit requirement");
        } finally {
            setSubmitting(false);
        }
    };

    const handleCancel = async () => {
        if (!window.confirm("Are you sure you want to cancel this requirement?")) {
            return;
        }

        setSubmitting(true);
        try {
            const res = await fetch(`${API_BASE}api/requirements/${id}/cancel`, {
                method: "PATCH",
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            if (res.ok) {
                toast.success("Requirement cancelled");
                fetchRequirement();
            } else {
                throw new Error(data.message);
            }
        } catch (err) {
            toast.error(err.message || "Failed to cancel requirement");
        } finally {
            setSubmitting(false);
        }
    };

    const getStatusColor = (status) => {
        const colors = {
            draft: "bg-gray-100 text-gray-700 border-gray-300",
            pending: "bg-yellow-100 text-yellow-700 border-yellow-300",
            "under-review": "bg-blue-100 text-blue-700 border-blue-300",
            approved: "bg-green-100 text-green-700 border-green-300",
            rejected: "bg-red-100 text-red-700 border-red-300",
            fulfilled: "bg-purple-100 text-purple-700 border-purple-300",
            cancelled: "bg-gray-200 text-gray-600 border-gray-400"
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

    if (loading) {
        return (
            <div className="min-h-screen pt-20 flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-blue-500"></div>
            </div>
        );
    }

    if (!requirement) {
        return (
            <div className="min-h-screen pt-20 flex items-center justify-center">
                <div className="text-center">
                    <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">Requirement not found</p>
                </div>
            </div>
        );
    }

    const canEdit = ["draft", "rejected"].includes(requirement.status);
    const canSubmit = requirement.status === "draft";
    const canCancel = ["draft", "pending"].includes(requirement.status);

    return (
        <div className="min-h-screen bg-gray-50 pt-20 pb-12">
            <div className="max-w-4xl mx-auto px-4">
                {/* Header */}
                <div className="mb-6">
                    <Link
                        to="/agent/dashboard"
                        className="inline-flex items-center text-gray-600 hover:text-gray-800 mb-4"
                    >
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Back to Dashboard
                    </Link>

                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-800">{requirement.companyName}</h1>
                            <p className="text-gray-500">{requirement.serviceType} • {requirement.numberOfWorkers} workers needed</p>
                        </div>
                        <div className="flex items-center gap-3">
                            <span className={`px-4 py-2 rounded-lg text-sm font-medium border ${getStatusColor(requirement.status)}`}>
                                {requirement.status.replace("-", " ")}
                            </span>
                            <span className={`px-3 py-2 rounded-lg text-sm font-medium ${getUrgencyColor(requirement.urgency)}`}>
                                {requirement.urgency}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Status Messages */}
                {requirement.status === "rejected" && requirement.rejectionReason && (
                    <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 flex gap-3">
                        <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                        <div>
                            <p className="font-medium text-red-800">Requirement Rejected</p>
                            <p className="text-red-700 text-sm mt-1">{requirement.rejectionReason}</p>
                            <p className="text-red-600 text-xs mt-2">You can edit and resubmit this requirement.</p>
                        </div>
                    </div>
                )}

                {requirement.status === "approved" && (
                    <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6 flex gap-3">
                        <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                        <div>
                            <p className="font-medium text-green-800">Requirement Approved!</p>
                            <p className="text-green-700 text-sm mt-1">
                                Admin has approved this requirement. Workers will be assigned soon.
                            </p>
                        </div>
                    </div>
                )}

                {requirement.adminNotes && (
                    <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 flex gap-3">
                        <Info className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                        <div>
                            <p className="font-medium text-blue-800">Admin Notes</p>
                            <p className="text-blue-700 text-sm mt-1">{requirement.adminNotes}</p>
                        </div>
                    </div>
                )}

                {/* Main Content */}
                <div className="grid md:grid-cols-2 gap-6">
                    {/* Company Details */}
                    <div className="bg-white rounded-xl shadow-sm p-6">
                        <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <Building2 className="w-5 h-5 text-blue-500" />
                            Company Details
                        </h2>
                        <div className="space-y-3">
                            <div>
                                <p className="text-sm text-gray-500">Company Name</p>
                                <p className="font-medium">{requirement.companyName}</p>
                            </div>
                            <div className="flex items-center gap-3">
                                <User className="w-4 h-4 text-gray-400" />
                                <div>
                                    <p className="text-sm text-gray-500">Contact Person</p>
                                    <p className="font-medium">{requirement.contactPerson}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <Phone className="w-4 h-4 text-gray-400" />
                                <div>
                                    <p className="text-sm text-gray-500">Phone</p>
                                    <p className="font-medium">+91 {requirement.contactPhone}</p>
                                </div>
                            </div>
                            {requirement.contactEmail && (
                                <div className="flex items-center gap-3">
                                    <Mail className="w-4 h-4 text-gray-400" />
                                    <div>
                                        <p className="text-sm text-gray-500">Email</p>
                                        <p className="font-medium">{requirement.contactEmail}</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Requirement Details */}
                    <div className="bg-white rounded-xl shadow-sm p-6">
                        <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <Briefcase className="w-5 h-5 text-blue-500" />
                            Requirement Details
                        </h2>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-gray-500">Service Type</p>
                                <p className="font-medium">{requirement.serviceType}</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">Workers Needed</p>
                                <p className="font-medium">{requirement.numberOfWorkers}</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">Experience</p>
                                <p className="font-medium">{requirement.experienceRequired || "Not specified"}</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">Gender Preference</p>
                                <p className="font-medium capitalize">{requirement.gender}</p>
                            </div>
                            {requirement.ageRange && (
                                <>
                                    <div>
                                        <p className="text-sm text-gray-500">Age Range</p>
                                        <p className="font-medium">{requirement.ageRange.min} - {requirement.ageRange.max} years</p>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Work Details */}
                    <div className="bg-white rounded-xl shadow-sm p-6">
                        <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <Clock className="w-5 h-5 text-blue-500" />
                            Work Details
                        </h2>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-gray-500">Work Type</p>
                                <p className="font-medium capitalize">{requirement.workType}</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">Hours Per Day</p>
                                <p className="font-medium">{requirement.workingHoursPerDay} hours</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">Working Days</p>
                                <p className="font-medium">{requirement.workingDays}</p>
                            </div>
                            {requirement.shiftTiming && (
                                <div>
                                    <p className="text-sm text-gray-500">Shift Timing</p>
                                    <p className="font-medium">{requirement.shiftTiming}</p>
                                </div>
                            )}
                            {requirement.expectedStartDate && (
                                <div>
                                    <p className="text-sm text-gray-500">Expected Start Date</p>
                                    <p className="font-medium">
                                        {new Date(requirement.expectedStartDate).toLocaleDateString('en-IN', {
                                            day: 'numeric',
                                            month: 'short',
                                            year: 'numeric'
                                        })}
                                    </p>
                                </div>
                            )}
                            {requirement.duration && (
                                <div>
                                    <p className="text-sm text-gray-500">Duration</p>
                                    <p className="font-medium">{requirement.duration}</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Compensation */}
                    <div className="bg-white rounded-xl shadow-sm p-6">
                        <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <IndianRupee className="w-5 h-5 text-blue-500" />
                            Compensation
                        </h2>
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <p className="text-gray-500">Salary</p>
                                <p className="text-2xl font-bold text-green-600">
                                    ₹{requirement.salaryOffered?.toLocaleString()}
                                    <span className="text-sm font-normal text-gray-500">/{requirement.salaryType}</span>
                                </p>
                            </div>
                            {requirement.additionalBenefits && (
                                <div>
                                    <p className="text-sm text-gray-500">Additional Benefits</p>
                                    <p className="font-medium mt-1">{requirement.additionalBenefits}</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Location */}
                <div className="bg-white rounded-xl shadow-sm p-6 mt-6">
                    <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                        <MapPin className="w-5 h-5 text-blue-500" />
                        Work Location
                    </h2>
                    <div className="grid md:grid-cols-4 gap-4">
                        <div className="md:col-span-2">
                            <p className="text-sm text-gray-500">Address</p>
                            <p className="font-medium">{requirement.workLocation?.address}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">City</p>
                            <p className="font-medium">{requirement.workLocation?.city}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">State</p>
                            <p className="font-medium">{requirement.workLocation?.state}</p>
                        </div>
                        {requirement.workLocation?.pincode && (
                            <div>
                                <p className="text-sm text-gray-500">Pincode</p>
                                <p className="font-medium">{requirement.workLocation.pincode}</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Description & Special Requirements */}
                {(requirement.description || requirement.specialRequirements) && (
                    <div className="bg-white rounded-xl shadow-sm p-6 mt-6">
                        {requirement.description && (
                            <div className="mb-4">
                                <h2 className="font-semibold text-gray-800 mb-2">Description</h2>
                                <p className="text-gray-600 whitespace-pre-wrap">{requirement.description}</p>
                            </div>
                        )}
                        {requirement.specialRequirements && (
                            <div>
                                <h2 className="font-semibold text-gray-800 mb-2">Special Requirements</h2>
                                <p className="text-gray-600 whitespace-pre-wrap">{requirement.specialRequirements}</p>
                            </div>
                        )}
                    </div>
                )}

                {/* Assigned Workers (if any) */}
                {requirement.assignedWorkers?.length > 0 && (
                    <div className="bg-white rounded-xl shadow-sm p-6 mt-6">
                        <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <Users className="w-5 h-5 text-blue-500" />
                            Assigned Workers ({requirement.assignedWorkers.length}/{requirement.numberOfWorkers})
                        </h2>
                        <div className="space-y-3">
                            {requirement.assignedWorkers.map((worker, index) => (
                                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                    <div>
                                        <p className="font-medium">{worker.workSeeker?.name}</p>
                                        <p className="text-sm text-gray-500">{worker.workSeeker?.phone}</p>
                                    </div>
                                    <span className={`px-2 py-1 rounded text-xs font-medium ${worker.status === 'confirmed' ? 'bg-green-100 text-green-700' :
                                            worker.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                                                'bg-red-100 text-red-700'
                                        }`}>
                                        {worker.status}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Action Buttons */}
                <div className="mt-8 flex flex-wrap gap-4">
                    {canEdit && (
                        <Link
                            to={`/agent/requirement/${id}/edit`}
                            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                        >
                            <Edit2 className="w-4 h-4" />
                            Edit Requirement
                        </Link>
                    )}
                    {canSubmit && (
                        <button
                            onClick={handleSubmit}
                            disabled={submitting}
                            className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50"
                        >
                            <Send className="w-4 h-4" />
                            {submitting ? "Submitting..." : "Submit for Review"}
                        </button>
                    )}
                    {canCancel && (
                        <button
                            onClick={handleCancel}
                            disabled={submitting}
                            className="flex items-center gap-2 px-6 py-3 border border-red-300 text-red-600 rounded-lg hover:bg-red-50 transition disabled:opacity-50"
                        >
                            <X className="w-4 h-4" />
                            Cancel Requirement
                        </button>
                    )}
                </div>

                {/* Timestamps */}
                <div className="mt-8 text-sm text-gray-400 flex flex-wrap gap-4">
                    <p>Created: {new Date(requirement.createdAt).toLocaleString()}</p>
                    {requirement.submittedAt && (
                        <p>Submitted: {new Date(requirement.submittedAt).toLocaleString()}</p>
                    )}
                    {requirement.reviewedAt && (
                        <p>Reviewed: {new Date(requirement.reviewedAt).toLocaleString()}</p>
                    )}
                </div>
            </div>
        </div>
    );
}
