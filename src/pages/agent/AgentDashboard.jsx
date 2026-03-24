// src/pages/agent/AgentDashboard.jsx
import React, { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import {
    FileText,
    Plus,
    Clock,
    CheckCircle,
    XCircle,
    AlertCircle,
    Eye,
    Edit2,
    Send,
    Filter,
    Search,
    Building2,
    Users,
    MapPin,
    IndianRupee,
    Calendar,
    LogOut,
    Menu,
    X,
    ChevronRight,
    Briefcase,
    TrendingUp
} from "lucide-react";
import toast from "react-hot-toast";

const API_BASE = import.meta.env.VITE_SERVER_ROUTE || "http://localhost:8800/";

export default function AgentDashboard() {
    const { user, token, logout } = useAuth();
    const navigate = useNavigate();

    const [requirements, setRequirements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({});
    const [statusFilter, setStatusFilter] = useState("all");
    const [searchTerm, setSearchTerm] = useState("");
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [activeTab, setActiveTab] = useState("dashboard");

    useEffect(() => {
        if (!user || user.role !== "agent") {
            navigate("/agent/login");
            return;
        }
        fetchRequirements();
    }, [user, statusFilter]);

    const fetchRequirements = async () => {
        try {
            const res = await fetch(
                `${API_BASE}api/requirements/my-requirements?status=${statusFilter}`,
                { headers: { Authorization: `Bearer ${token}` } }
            );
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

    const handleLogout = () => {
        logout();
        navigate("/agent/login");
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
            low: "text-green-600",
            medium: "text-yellow-600",
            high: "text-orange-600",
            urgent: "text-red-600"
        };
        return colors[urgency] || "text-gray-600";
    };

    const filteredRequirements = requirements.filter(req =>
        req.companyName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.serviceType?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.workLocation?.city?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const StatCard = ({ icon: Icon, label, value, color, onClick }) => (
        <div
            onClick={onClick}
            className={`bg-white rounded-xl p-4 shadow-sm border border-gray-100 cursor-pointer hover:shadow-md transition ${onClick ? 'hover:border-blue-300' : ''}`}
        >
            <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${color}`}>
                    <Icon className="w-5 h-5" />
                </div>
                <div>
                    <p className="text-2xl font-bold text-gray-800">{value}</p>
                    <p className="text-sm text-gray-500">{label}</p>
                </div>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-gray-50 pt-16">
            {/* Mobile Header */}
            <div className="lg:hidden bg-white shadow-sm p-4 flex items-center justify-between">
                <button onClick={() => setSidebarOpen(true)} className="p-2">
                    <Menu className="w-6 h-6" />
                </button>
                <h1 className="font-bold text-lg">Agent Dashboard</h1>
                <div className="w-10"></div>
            </div>

            {/* Sidebar */}
            <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform transition-transform duration-300 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="p-4 border-b">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold">
                                {user?.name?.charAt(0) || "A"}
                            </div>
                            <div>
                                <p className="font-semibold text-gray-800">{user?.name}</p>
                                <p className="text-xs text-gray-500">Agent</p>
                            </div>
                        </div>
                        <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1">
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                <nav className="p-4 space-y-2">
                    <button
                        onClick={() => setActiveTab("dashboard")}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${activeTab === "dashboard" ? "bg-blue-50 text-blue-600" : "text-gray-600 hover:bg-gray-50"}`}
                    >
                        <TrendingUp className="w-5 h-5" />
                        Dashboard
                    </button>
                    <button
                        onClick={() => setActiveTab("requirements")}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${activeTab === "requirements" ? "bg-blue-50 text-blue-600" : "text-gray-600 hover:bg-gray-50"}`}
                    >
                        <FileText className="w-5 h-5" />
                        My Requirements
                    </button>
                    <Link
                        to="/agent/new-requirement"
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-gray-600 hover:bg-gray-50 transition"
                    >
                        <Plus className="w-5 h-5" />
                        New Requirement
                    </Link>
                </nav>

                <div className="absolute bottom-0 left-0 right-0 p-4 border-t">
                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-red-600 hover:bg-red-50 transition"
                    >
                        <LogOut className="w-5 h-5" />
                        Logout
                    </button>
                </div>
            </aside>

            {/* Overlay */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Main Content */}
            <main className="lg:ml-64 p-4 lg:p-8">
                {activeTab === "dashboard" && (
                    <>
                        {/* Welcome Banner */}
                        <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-2xl p-6 text-white mb-6">
                            <h1 className="text-2xl font-bold mb-2">Welcome back, {user?.name}!</h1>
                            <p className="text-blue-100 mb-4">Submit worker requirements and track their status here.</p>
                            <Link
                                to="/agent/new-requirement"
                                className="inline-flex items-center gap-2 bg-white text-blue-600 px-4 py-2 rounded-lg font-medium hover:bg-blue-50 transition"
                            >
                                <Plus className="w-5 h-5" />
                                Submit New Requirement
                            </Link>
                        </div>

                        {/* Stats */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                            <StatCard
                                icon={Clock}
                                label="Pending"
                                value={stats.pending || 0}
                                color="bg-yellow-100 text-yellow-600"
                                onClick={() => { setStatusFilter("pending"); setActiveTab("requirements"); }}
                            />
                            <StatCard
                                icon={Eye}
                                label="Under Review"
                                value={stats["under-review"] || 0}
                                color="bg-blue-100 text-blue-600"
                                onClick={() => { setStatusFilter("under-review"); setActiveTab("requirements"); }}
                            />
                            <StatCard
                                icon={CheckCircle}
                                label="Approved"
                                value={stats.approved || 0}
                                color="bg-green-100 text-green-600"
                                onClick={() => { setStatusFilter("approved"); setActiveTab("requirements"); }}
                            />
                            <StatCard
                                icon={XCircle}
                                label="Rejected"
                                value={stats.rejected || 0}
                                color="bg-red-100 text-red-600"
                                onClick={() => { setStatusFilter("rejected"); setActiveTab("requirements"); }}
                            />
                        </div>

                        {/* Recent Requirements */}
                        <div className="bg-white rounded-xl shadow-sm p-6">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-lg font-semibold">Recent Requirements</h2>
                                <button
                                    onClick={() => setActiveTab("requirements")}
                                    className="text-blue-600 text-sm hover:underline"
                                >
                                    View All
                                </button>
                            </div>

                            {loading ? (
                                <div className="flex justify-center py-8">
                                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-blue-500"></div>
                                </div>
                            ) : requirements.length === 0 ? (
                                <div className="text-center py-8">
                                    <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                                    <p className="text-gray-500">No requirements submitted yet</p>
                                    <Link
                                        to="/agent/new-requirement"
                                        className="inline-flex items-center gap-2 text-blue-600 mt-2 hover:underline"
                                    >
                                        <Plus className="w-4 h-4" />
                                        Submit your first requirement
                                    </Link>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {requirements.slice(0, 5).map((req) => (
                                        <Link
                                            key={req._id}
                                            to={`/agent/requirement/${req._id}`}
                                            className="block p-4 border rounded-lg hover:border-blue-300 hover:shadow-sm transition"
                                        >
                                            <div className="flex items-start justify-between">
                                                <div>
                                                    <h3 className="font-medium text-gray-800">{req.companyName}</h3>
                                                    <p className="text-sm text-gray-500">
                                                        {req.serviceType} • {req.numberOfWorkers} workers
                                                    </p>
                                                    <p className="text-xs text-gray-400 mt-1">
                                                        <MapPin className="w-3 h-3 inline mr-1" />
                                                        {req.workLocation?.city}
                                                    </p>
                                                </div>
                                                <div className="text-right">
                                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(req.status)}`}>
                                                        {req.status}
                                                    </span>
                                                    <p className={`text-xs mt-1 ${getUrgencyColor(req.urgency)}`}>
                                                        {req.urgency}
                                                    </p>
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>
                    </>
                )}

                {activeTab === "requirements" && (
                    <>
                        <div className="flex items-center justify-between mb-6">
                            <h1 className="text-2xl font-bold text-gray-800">My Requirements</h1>
                            <Link
                                to="/agent/new-requirement"
                                className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
                            >
                                <Plus className="w-5 h-5" />
                                New Requirement
                            </Link>
                        </div>

                        {/* Filters */}
                        <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
                            <div className="flex flex-col md:flex-row gap-4">
                                <div className="flex-1 relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                                    <input
                                        type="text"
                                        placeholder="Search by company, service type, city..."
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
                                    <option value="draft">Draft</option>
                                    <option value="pending">Pending</option>
                                    <option value="under-review">Under Review</option>
                                    <option value="approved">Approved</option>
                                    <option value="rejected">Rejected</option>
                                    <option value="fulfilled">Fulfilled</option>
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
                                <p className="text-gray-500 mb-4">
                                    {searchTerm || statusFilter !== "all"
                                        ? "Try adjusting your filters"
                                        : "Start by submitting your first requirement"}
                                </p>
                                <Link
                                    to="/agent/new-requirement"
                                    className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                                >
                                    <Plus className="w-5 h-5" />
                                    Submit Requirement
                                </Link>
                            </div>
                        ) : (
                            <div className="grid gap-4">
                                {filteredRequirements.map((req) => (
                                    <div key={req._id} className="bg-white rounded-xl shadow-sm p-4 md:p-6 hover:shadow-md transition">
                                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                                            <div className="flex-1">
                                                <div className="flex items-start gap-3">
                                                    <div className="p-2 bg-blue-100 rounded-lg">
                                                        <Building2 className="w-5 h-5 text-blue-600" />
                                                    </div>
                                                    <div>
                                                        <h3 className="font-semibold text-gray-800">{req.companyName}</h3>
                                                        <p className="text-sm text-gray-500">{req.contactPerson}</p>
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
                                                    <div className="flex items-center gap-2 text-sm text-gray-600">
                                                        <Briefcase className="w-4 h-4" />
                                                        {req.serviceType}
                                                    </div>
                                                    <div className="flex items-center gap-2 text-sm text-gray-600">
                                                        <Users className="w-4 h-4" />
                                                        {req.numberOfWorkers} workers
                                                    </div>
                                                    <div className="flex items-center gap-2 text-sm text-gray-600">
                                                        <MapPin className="w-4 h-4" />
                                                        {req.workLocation?.city}
                                                    </div>
                                                    <div className="flex items-center gap-2 text-sm text-gray-600">
                                                        <IndianRupee className="w-4 h-4" />
                                                        ₹{req.salaryOffered?.toLocaleString()}/{req.salaryType}
                                                    </div>
                                                </div>

                                                {req.rejectionReason && (
                                                    <div className="mt-3 p-3 bg-red-50 rounded-lg">
                                                        <p className="text-sm text-red-700">
                                                            <strong>Rejection Reason:</strong> {req.rejectionReason}
                                                        </p>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="flex flex-row md:flex-col items-center md:items-end gap-3">
                                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(req.status)}`}>
                                                    {req.status.replace("-", " ")}
                                                </span>
                                                <span className={`text-xs font-medium ${getUrgencyColor(req.urgency)}`}>
                                                    {req.urgency} priority
                                                </span>
                                                <p className="text-xs text-gray-400">
                                                    {new Date(req.createdAt).toLocaleDateString()}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex gap-2 mt-4 pt-4 border-t">
                                            <Link
                                                to={`/agent/requirement/${req._id}`}
                                                className="flex items-center gap-1 px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition"
                                            >
                                                <Eye className="w-4 h-4" />
                                                View
                                            </Link>
                                            {["draft", "rejected"].includes(req.status) && (
                                                <Link
                                                    to={`/agent/requirement/${req._id}/edit`}
                                                    className="flex items-center gap-1 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition"
                                                >
                                                    <Edit2 className="w-4 h-4" />
                                                    Edit
                                                </Link>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </>
                )}
            </main>
        </div>
    );
}
