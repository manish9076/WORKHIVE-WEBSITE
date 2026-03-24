import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import {
    Briefcase,
    Clock,
    CheckCircle,
    XCircle,
    Star,
    User,
    LogOut,
    MapPin,
    Phone,
    Calendar,
    Play,
    Check,
    AlertCircle,
    Loader2,
    ChevronDown,
    ChevronUp,
    IndianRupee,
} from "lucide-react";

export default function WorkSeekerDashboard() {
    const navigate = useNavigate();
    const { user, token, isAuthenticated, isWorkSeeker, logout } = useAuth();
    const [workSeeker, setWorkSeeker] = useState(null);
    const [jobs, setJobs] = useState([]);
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [jobsLoading, setJobsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("jobs");
    const [expandedJob, setExpandedJob] = useState(null);
    const [completionNotes, setCompletionNotes] = useState({});
    const [actionLoading, setActionLoading] = useState(null);

    useEffect(() => {
        // Route is already protected by WorkSeekerRoute, so just fetch data
        console.log('=== WorkSeekerDashboard mounted ===');
        console.log('isAuthenticated:', isAuthenticated);
        console.log('isWorkSeeker:', isWorkSeeker);
        console.log('User role:', user?.role);
        console.log('Token available:', !!token);
        console.log('Token preview:', token?.substring(0, 50) + '...');

        if (token) {
            fetchProfile();
            fetchJobs();
            fetchReviews();
        }
    }, [token]);

    const fetchProfile = async () => {
        try {
            const res = await fetch("http://localhost:8800/api/workseeker/profile", {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);
            setWorkSeeker(data);
        } catch (error) {
            toast.error(error.message);
            if (error.message.includes("token") || error.message.includes("auth")) {
                handleLogout();
            }
        } finally {
            setLoading(false);
        }
    };

    const fetchJobs = async () => {
        try {
            console.log('=== FETCHING JOBS ===');
            console.log('Token:', token?.substring(0, 30) + '...');

            const res = await fetch("http://localhost:8800/api/workseeker/jobs", {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            console.log('Response status:', res.status);
            const data = await res.json();
            console.log('Jobs API full response:', JSON.stringify(data, null, 2));

            if (!res.ok) {
                console.error('API Error:', data.message);
                throw new Error(data.message);
            }

            // API returns { jobs, pagination }
            const jobsList = data.jobs || [];
            console.log('Setting jobs, count:', jobsList.length);
            setJobs(jobsList);
        } catch (error) {
            console.error("Error fetching jobs:", error);
            toast.error("Failed to load jobs: " + error.message);
        } finally {
            setJobsLoading(false);
        }
    };

    const fetchReviews = async () => {
        try {
            const res = await fetch("http://localhost:8800/api/workseeker/reviews", {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);
            // API returns { reviews, pagination }
            setReviews(data.reviews || []);
        } catch (error) {
            console.error("Error fetching reviews:", error);
        }
    };

    const handleLogout = async () => {
        await logout();
        navigate("/loginuser");
    };

    const handleAcceptJob = async (jobId) => {
        setActionLoading(jobId);
        try {
            const res = await fetch(
                `http://localhost:8800/api/workseeker/jobs/${jobId}/accept`,
                {
                    method: "PUT",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);
            toast.success("Job accepted successfully!");
            fetchJobs();
        } catch (error) {
            toast.error(error.message);
        } finally {
            setActionLoading(null);
        }
    };

    const handleStartWork = async (jobId) => {
        setActionLoading(jobId);
        try {
            const res = await fetch(
                `http://localhost:8800/api/workseeker/jobs/${jobId}/start`,
                {
                    method: "PUT",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);
            toast.success("Work started!");
            fetchJobs();
        } catch (error) {
            toast.error(error.message);
        } finally {
            setActionLoading(null);
        }
    };

    const handleCompleteWork = async (jobId) => {
        setActionLoading(jobId);
        try {
            const res = await fetch(
                `http://localhost:8800/api/workseeker/jobs/${jobId}/complete`,
                {
                    method: "PUT",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        completionNotes: completionNotes[jobId] || "",
                    }),
                }
            );
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);
            toast.success("Work marked as completed!");
            fetchJobs();
            fetchProfile(); // Update completed jobs count
        } catch (error) {
            toast.error(error.message);
        } finally {
            setActionLoading(null);
        }
    };

    const getStatusBadge = (status) => {
        const statusConfig = {
            pending: { color: "bg-yellow-100 text-yellow-700", icon: Clock },
            assigned: { color: "bg-orange-100 text-orange-700", icon: AlertCircle },
            confirmed: { color: "bg-blue-100 text-blue-700", icon: CheckCircle },
            "in-progress": { color: "bg-purple-100 text-purple-700", icon: Play },
            completed: { color: "bg-green-100 text-green-700", icon: Check },
            cancelled: { color: "bg-red-100 text-red-700", icon: XCircle },
        };
        const config = statusConfig[status] || statusConfig.pending;
        const Icon = config.icon;
        return (
            <span
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${config.color}`}
            >
                <Icon size={14} />
                {status?.charAt(0).toUpperCase() + status?.slice(1)}
            </span>
        );
    };

    const getVerificationBadge = () => {
        if (!workSeeker) return null;
        const statusConfig = {
            pending: { color: "bg-yellow-100 text-yellow-700", text: "Pending Verification" },
            approved: { color: "bg-green-100 text-green-700", text: "Verified" },
            rejected: { color: "bg-red-100 text-red-700", text: "Rejected" },
            suspended: { color: "bg-gray-100 text-gray-700", text: "Suspended" },
        };
        const config = statusConfig[workSeeker.status] || statusConfig.pending;
        return (
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${config.color}`}>
                {config.text}
            </span>
        );
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 pt-16 flex items-center justify-center">
                <Loader2 className="animate-spin text-blue-600" size={48} />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 pt-16">
            {/* Header */}
            <header className="bg-white shadow-sm sticky top-16 z-10">
                <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        {workSeeker?.profilePhoto ? (
                            <img
                                src={workSeeker.profilePhoto}
                                alt={workSeeker.name}
                                className="w-12 h-12 rounded-full object-cover"
                            />
                        ) : (
                            <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                                <User size={24} className="text-blue-600" />
                            </div>
                        )}
                        <div>
                            <h1 className="font-semibold text-gray-800">{workSeeker?.name}</h1>
                            {getVerificationBadge()}
                        </div>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                    >
                        <LogOut size={18} />
                        Logout
                    </button>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 py-6">
                {/* Verification Warning */}
                {workSeeker?.status === "pending" && (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6 flex items-start gap-3">
                        <AlertCircle className="text-amber-600 flex-shrink-0 mt-0.5" size={20} />
                        <div>
                            <h3 className="font-medium text-amber-800">Account Under Review</h3>
                            <p className="text-amber-700 text-sm">
                                Your profile is being reviewed by our admin team. You won't be able to accept jobs until your account is verified.
                            </p>
                        </div>
                    </div>
                )}

                {workSeeker?.status === "rejected" && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 flex items-start gap-3">
                        <XCircle className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
                        <div>
                            <h3 className="font-medium text-red-800">Account Rejected</h3>
                            <p className="text-red-700 text-sm">
                                Unfortunately, your application was not approved. Please contact support for more information.
                            </p>
                        </div>
                    </div>
                )}

                {/* Stats Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                    <div className="bg-white rounded-xl p-4 shadow-sm">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-100 rounded-lg">
                                <Briefcase className="text-blue-600" size={20} />
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">Total Jobs</p>
                                <p className="text-xl font-bold text-gray-800">{jobs.length}</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-xl p-4 shadow-sm">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-green-100 rounded-lg">
                                <CheckCircle className="text-green-600" size={20} />
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">Completed</p>
                                <p className="text-xl font-bold text-gray-800">
                                    {workSeeker?.completedJobs || 0}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-xl p-4 shadow-sm">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-yellow-100 rounded-lg">
                                <Star className="text-yellow-600" size={20} />
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">Rating</p>
                                <p className="text-xl font-bold text-gray-800">
                                    {workSeeker?.averageRating?.toFixed(1) || "N/A"}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-xl p-4 shadow-sm">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-purple-100 rounded-lg">
                                <Star className="text-purple-600" size={20} />
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">Reviews</p>
                                <p className="text-xl font-bold text-gray-800">
                                    {workSeeker?.totalReviews || 0}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Tabs */}
                <div className="bg-white rounded-xl shadow-sm mb-6">
                    <div className="border-b border-gray-200">
                        <nav className="flex">
                            <button
                                onClick={() => setActiveTab("jobs")}
                                className={`px-6 py-4 font-medium transition ${activeTab === "jobs"
                                    ? "text-blue-600 border-b-2 border-blue-600"
                                    : "text-gray-500 hover:text-gray-700"
                                    }`}
                            >
                                My Jobs
                            </button>
                            <button
                                onClick={() => setActiveTab("reviews")}
                                className={`px-6 py-4 font-medium transition ${activeTab === "reviews"
                                    ? "text-blue-600 border-b-2 border-blue-600"
                                    : "text-gray-500 hover:text-gray-700"
                                    }`}
                            >
                                Reviews
                            </button>
                            <button
                                onClick={() => setActiveTab("profile")}
                                className={`px-6 py-4 font-medium transition ${activeTab === "profile"
                                    ? "text-blue-600 border-b-2 border-blue-600"
                                    : "text-gray-500 hover:text-gray-700"
                                    }`}
                            >
                                Profile
                            </button>
                        </nav>
                    </div>

                    <div className="p-6">
                        {/* Jobs Tab */}
                        {activeTab === "jobs" && (
                            <div>
                                {jobsLoading ? (
                                    <div className="text-center py-8">
                                        <Loader2 className="animate-spin mx-auto text-blue-600" size={32} />
                                    </div>
                                ) : jobs.length === 0 ? (
                                    <div className="text-center py-12">
                                        <Briefcase className="mx-auto text-gray-300 mb-4" size={48} />
                                        <h3 className="text-lg font-medium text-gray-600">No jobs assigned yet</h3>
                                        <p className="text-gray-500">
                                            Jobs will appear here once admin assigns them to you
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {jobs.map((job) => (
                                            <div
                                                key={job._id}
                                                className="border border-gray-200 rounded-lg overflow-hidden"
                                            >
                                                <div
                                                    className="p-4 cursor-pointer hover:bg-gray-50 transition"
                                                    onClick={() =>
                                                        setExpandedJob(expandedJob === job._id ? null : job._id)
                                                    }
                                                >
                                                    <div className="flex items-start justify-between">
                                                        <div className="flex-1">
                                                            <div className="flex items-center gap-3 mb-2">
                                                                <h3 className="font-semibold text-gray-800">
                                                                    {job.items?.[0]?.serviceTitle || job.items?.[0]?.subServiceName || "Service Booking"}
                                                                </h3>
                                                                {getStatusBadge(job.status)}
                                                            </div>
                                                            <p className="text-sm text-gray-600 mb-2">
                                                                {job.items?.length > 1 && `+${job.items.length - 1} more services`}
                                                            </p>
                                                            <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                                                                <span className="flex items-center gap-1">
                                                                    <User size={14} />
                                                                    {job.user?.name || "Customer"}
                                                                </span>
                                                                <span className="flex items-center gap-1">
                                                                    <Calendar size={14} />
                                                                    {new Date(job.scheduledDate).toLocaleDateString()}
                                                                </span>
                                                                <span className="flex items-center gap-1">
                                                                    <Clock size={14} />
                                                                    {job.scheduledTime}
                                                                </span>
                                                                <span className="flex items-center gap-1 font-medium text-green-600">
                                                                    <IndianRupee size={14} />
                                                                    {job.total}
                                                                </span>
                                                            </div>
                                                        </div>
                                                        {expandedJob === job._id ? (
                                                            <ChevronUp className="text-gray-400" size={20} />
                                                        ) : (
                                                            <ChevronDown className="text-gray-400" size={20} />
                                                        )}
                                                    </div>
                                                </div>

                                                {expandedJob === job._id && (
                                                    <div className="px-4 pb-4 border-t border-gray-100 pt-4 bg-gray-50">
                                                        {/* Services List */}
                                                        <div className="mb-4">
                                                            <p className="text-sm text-gray-500 mb-2">Services Ordered</p>
                                                            <div className="bg-white rounded-lg p-3 space-y-2">
                                                                {job.items?.map((item, idx) => (
                                                                    <div key={idx} className="flex justify-between items-center text-sm">
                                                                        <span className="text-gray-700">
                                                                            {item.serviceTitle} - {item.subServiceName}
                                                                        </span>
                                                                        <span className="font-medium">₹{item.price}</span>
                                                                    </div>
                                                                ))}
                                                                <div className="border-t pt-2 flex justify-between font-semibold">
                                                                    <span>Total</span>
                                                                    <span className="text-green-600">₹{job.total}</span>
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <div className="grid md:grid-cols-2 gap-4 mb-4">
                                                            <div>
                                                                <p className="text-sm text-gray-500 mb-1">Customer Details</p>
                                                                <p className="font-medium">{job.user?.name}</p>
                                                                <p className="text-sm text-gray-600 flex items-center gap-1">
                                                                    <Phone size={12} /> {job.phone || job.user?.phone || "N/A"}
                                                                </p>
                                                            </div>
                                                            <div>
                                                                <p className="text-sm text-gray-500 mb-1">Service Address</p>
                                                                <p className="text-sm text-gray-700 flex items-start gap-1">
                                                                    <MapPin size={14} className="mt-0.5 flex-shrink-0" />
                                                                    {job.address}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <div className="mb-4">
                                                            <p className="text-sm text-gray-500 mb-1">Scheduled Time</p>
                                                            <p className="font-medium">{job.scheduledTime}</p>
                                                        </div>

                                                        {job.notes && (
                                                            <div className="mb-4 bg-yellow-50 rounded-lg p-3">
                                                                <p className="text-sm text-gray-500 mb-1">Customer Notes</p>
                                                                <p className="text-sm text-gray-700">{job.notes}</p>
                                                            </div>
                                                        )}

                                                        {/* Action Buttons */}
                                                        <div className="flex flex-wrap gap-3">
                                                            {/* Accept Job - shown when job is assigned */}
                                                            {job.status === "assigned" && (
                                                                <button
                                                                    onClick={() => handleAcceptJob(job._id)}
                                                                    disabled={
                                                                        actionLoading === job._id ||
                                                                        workSeeker?.status !== "approved"
                                                                    }
                                                                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                                                >
                                                                    {actionLoading === job._id ? (
                                                                        <Loader2 className="animate-spin" size={16} />
                                                                    ) : (
                                                                        <CheckCircle size={16} />
                                                                    )}
                                                                    Accept Job
                                                                </button>
                                                            )}

                                                            {/* Start Work - shown when job is confirmed (accepted) */}
                                                            {job.status === "confirmed" && (
                                                                <button
                                                                    onClick={() => handleStartWork(job._id)}
                                                                    disabled={actionLoading === job._id}
                                                                    className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
                                                                >
                                                                    {actionLoading === job._id ? (
                                                                        <Loader2 className="animate-spin" size={16} />
                                                                    ) : (
                                                                        <Play size={16} />
                                                                    )}
                                                                    Start Work
                                                                </button>
                                                            )}

                                                            {/* Complete Work - shown when job is in-progress */}
                                                            {job.status === "in-progress" && (
                                                                <div className="w-full">
                                                                    <textarea
                                                                        placeholder="Add completion notes (optional, max 300 chars)"
                                                                        value={completionNotes[job._id] || ""}
                                                                        onChange={(e) => {
                                                                            const value = e.target.value.slice(0, 300);
                                                                            setCompletionNotes((prev) => ({
                                                                                ...prev,
                                                                                [job._id]: value,
                                                                            }));
                                                                        }}
                                                                        className="w-full border border-gray-300 rounded-lg px-3 py-2 mb-1 text-sm resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                                                        rows={2}
                                                                        maxLength={300}
                                                                    />
                                                                    <p className="text-xs text-gray-400 text-right mb-3">
                                                                        {(completionNotes[job._id] || "").length}/300
                                                                    </p>
                                                                    <button
                                                                        onClick={() => handleCompleteWork(job._id)}
                                                                        disabled={actionLoading === job._id}
                                                                        className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                                                                    >
                                                                        {actionLoading === job._id ? (
                                                                            <Loader2 className="animate-spin" size={16} />
                                                                        ) : (
                                                                            <Check size={16} />
                                                                        )}
                                                                        Mark as Completed
                                                                    </button>
                                                                </div>
                                                            )}

                                                            {job.status === "completed" && (
                                                                <div className="text-green-600 flex items-center gap-2">
                                                                    <CheckCircle size={16} />
                                                                    Job Completed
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
                        )}

                        {/* Reviews Tab */}
                        {activeTab === "reviews" && (
                            <div>
                                {reviews.length === 0 ? (
                                    <div className="text-center py-12">
                                        <Star className="mx-auto text-gray-300 mb-4" size={48} />
                                        <h3 className="text-lg font-medium text-gray-600">No reviews yet</h3>
                                        <p className="text-gray-500">
                                            Reviews from customers will appear here
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {reviews.map((review) => (
                                            <div
                                                key={review._id}
                                                className="border border-gray-200 rounded-lg p-4"
                                            >
                                                <div className="flex items-start justify-between mb-2">
                                                    <div>
                                                        <p className="font-medium">{review.user?.name || "Customer"}</p>
                                                        <p className="text-sm text-gray-500">
                                                            {new Date(review.createdAt).toLocaleDateString()}
                                                        </p>
                                                    </div>
                                                    <div className="flex items-center gap-1">
                                                        {[...Array(5)].map((_, i) => (
                                                            <Star
                                                                key={i}
                                                                size={16}
                                                                className={
                                                                    i < review.rating
                                                                        ? "text-yellow-400 fill-yellow-400"
                                                                        : "text-gray-300"
                                                                }
                                                            />
                                                        ))}
                                                    </div>
                                                </div>
                                                <p className="text-gray-700">{review.review}</p>
                                                {review.response && (
                                                    <div className="mt-3 pl-4 border-l-2 border-blue-200">
                                                        <p className="text-sm text-gray-500 mb-1">Your Response:</p>
                                                        <p className="text-gray-700 text-sm">{review.response}</p>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Profile Tab */}
                        {activeTab === "profile" && workSeeker && (
                            <div className="max-w-2xl">
                                <div className="flex items-start gap-6 mb-6">
                                    {workSeeker.profilePhoto ? (
                                        <img
                                            src={workSeeker.profilePhoto}
                                            alt={workSeeker.name}
                                            className="w-24 h-24 rounded-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-24 h-24 rounded-full bg-blue-100 flex items-center justify-center">
                                            <User size={40} className="text-blue-600" />
                                        </div>
                                    )}
                                    <div>
                                        <h2 className="text-2xl font-bold text-gray-800">{workSeeker.name}</h2>
                                        <p className="text-gray-600">{workSeeker.email}</p>
                                        <div className="mt-2">{getVerificationBadge()}</div>
                                    </div>
                                </div>

                                <div className="grid md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="text-sm text-gray-500">Phone</label>
                                        <p className="font-medium">{workSeeker.phone}</p>
                                    </div>
                                    <div>
                                        <label className="text-sm text-gray-500">Experience</label>
                                        <p className="font-medium">{workSeeker.experience} years</p>
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="text-sm text-gray-500">Address</label>
                                        <p className="font-medium">{workSeeker.address}</p>
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="text-sm text-gray-500">Services</label>
                                        <div className="flex flex-wrap gap-2 mt-1">
                                            {workSeeker.services?.map((service) => (
                                                <span
                                                    key={service._id}
                                                    className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm"
                                                >
                                                    {service.title}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                    {workSeeker.bio && (
                                        <div className="md:col-span-2">
                                            <label className="text-sm text-gray-500">About</label>
                                            <p className="font-medium">{workSeeker.bio}</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
