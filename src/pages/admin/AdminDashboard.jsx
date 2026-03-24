// src/pages/admin/AdminDashboard.jsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
    Users,
    ShoppingBag,
    DollarSign,
    TrendingUp,
    ClipboardList
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";

const API_BASE = import.meta.env.VITE_SERVER_ROUTE || "http://localhost:8800/";

export default function AdminDashboard() {
    const navigate = useNavigate();
    const { token } = useAuth();

    const [services, setServices] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(false);

    const [stats, setStats] = useState({
        totalServices: 0,
        instantServices: 0,
        permanentServices: 0,
        totalCategories: 0
    });

    const [userStats, setUserStats] = useState({
        totalUsers: 0,
        adminUsers: 0,
        regularUsers: 0,
        newUsers: 0
    });

    const [bookingStats, setBookingStats] = useState({
        totalBookings: 0,
        pendingBookings: 0,
        completedBookings: 0,
        totalRevenue: 0
    });

    useEffect(() => {
        fetchServices();
        fetchCategories();
        fetchUserStats();
        fetchBookingStats();
    }, []);

    useEffect(() => {
        setStats({
            totalServices: services.length,
            instantServices: services.filter(s => s.serviceType === "instant").length,
            permanentServices: services.filter(s => s.serviceType === "permanent").length,
            totalCategories: categories.length
        });
    }, [services, categories]);

    const fetchServices = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${API_BASE}api/services?limit=100`);
            const data = await res.json();
            setServices(data.services || []);
        } catch (err) {
            toast.error("Failed to load services");
        } finally {
            setLoading(false);
        }
    };

    const fetchCategories = async () => {
        try {
            const res = await fetch(`${API_BASE}api/categories`);
            const data = await res.json();
            setCategories(data);
        } catch (err) {
            toast.error("Failed to load categories");
        }
    };

    const fetchUserStats = async () => {
        try {
            const res = await fetch(`${API_BASE}api/auth/users/stats`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            setUserStats(data);
        } catch (err) {
            console.error("Failed to load user stats");
        }
    };

    const fetchBookingStats = async () => {
        try {
            const res = await fetch(`${API_BASE}api/bookings/admin/stats`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            setBookingStats(data);
        } catch (err) {
            console.error("Failed to load booking stats");
        }
    };

    return (
        <div>
            <h1 className="text-2xl font-bold mb-6">Dashboard</h1>

            {/* Services Stats */}
            <h2 className="text-lg font-semibold text-gray-700 mb-3">Services Overview</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                <div className="bg-white p-6 rounded-xl shadow">
                    <h3 className="text-gray-500 text-sm">Total Services</h3>
                    <p className="text-3xl font-bold text-gray-800">{stats.totalServices}</p>
                </div>
                <div className="bg-white p-6 rounded-xl shadow">
                    <h3 className="text-gray-500 text-sm">Instant Services</h3>
                    <p className="text-3xl font-bold text-blue-600">{stats.instantServices}</p>
                </div>
                <div className="bg-white p-6 rounded-xl shadow">
                    <h3 className="text-gray-500 text-sm">Permanent Services</h3>
                    <p className="text-3xl font-bold text-green-600">{stats.permanentServices}</p>
                </div>
                <div className="bg-white p-6 rounded-xl shadow">
                    <h3 className="text-gray-500 text-sm">Categories</h3>
                    <p className="text-3xl font-bold text-purple-600">{stats.totalCategories}</p>
                </div>
            </div>

            {/* Users & Bookings Stats */}
            <h2 className="text-lg font-semibold text-gray-700 mb-3">Users & Bookings</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                <div className="bg-white p-6 rounded-xl shadow">
                    <div className="flex items-center gap-3 mb-2">
                        <Users className="w-5 h-5 text-indigo-500" />
                        <h3 className="text-gray-500 text-sm">Total Users</h3>
                    </div>
                    <p className="text-3xl font-bold text-indigo-600">{userStats.totalUsers}</p>
                    <p className="text-xs text-gray-400 mt-1">+{userStats.newUsers} this month</p>
                </div>
                <div className="bg-white p-6 rounded-xl shadow">
                    <div className="flex items-center gap-3 mb-2">
                        <ClipboardList className="w-5 h-5 text-orange-500" />
                        <h3 className="text-gray-500 text-sm">Total Bookings</h3>
                    </div>
                    <p className="text-3xl font-bold text-orange-600">{bookingStats.totalBookings}</p>
                    <p className="text-xs text-gray-400 mt-1">{bookingStats.pendingBookings} pending</p>
                </div>
                <div className="bg-white p-6 rounded-xl shadow">
                    <div className="flex items-center gap-3 mb-2">
                        <ShoppingBag className="w-5 h-5 text-green-500" />
                        <h3 className="text-gray-500 text-sm">Completed</h3>
                    </div>
                    <p className="text-3xl font-bold text-green-600">{bookingStats.completedBookings}</p>
                </div>
                <div className="bg-white p-6 rounded-xl shadow">
                    <div className="flex items-center gap-3 mb-2">
                        <DollarSign className="w-5 h-5 text-emerald-500" />
                        <h3 className="text-gray-500 text-sm">Total Revenue</h3>
                    </div>
                    <p className="text-3xl font-bold text-emerald-600">Rs. {bookingStats.totalRevenue?.toFixed(2) || "0.00"}</p>
                </div>
            </div>

            {/* Quick Actions */}
            <h2 className="text-lg font-semibold text-gray-700 mb-3">Quick Actions</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                    onClick={() => navigate("/admin/add-service")}
                    className="bg-blue-600 text-white p-4 rounded-xl hover:bg-blue-700 transition flex items-center justify-center gap-2"
                >
                    <TrendingUp className="w-5 h-5" />
                    Add New Service
                </button>
                <button
                    onClick={() => navigate("/admin/orders")}
                    className="bg-orange-600 text-white p-4 rounded-xl hover:bg-orange-700 transition flex items-center justify-center gap-2"
                >
                    <ClipboardList className="w-5 h-5" />
                    View Orders
                </button>
                <button
                    onClick={() => navigate("/admin/users")}
                    className="bg-indigo-600 text-white p-4 rounded-xl hover:bg-indigo-700 transition flex items-center justify-center gap-2"
                >
                    <Users className="w-5 h-5" />
                    Manage Users
                </button>
            </div>
        </div>
    );
}
