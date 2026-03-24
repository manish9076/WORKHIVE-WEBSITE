// src/pages/admin/AdminUsers.jsx
import React, { useState, useEffect } from "react";
import { Trash2, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { validators } from "../../utils/validation";

const API_BASE = import.meta.env.VITE_SERVER_ROUTE || "http://localhost:8800/";

export default function AdminUsers() {
    const { token } = useAuth();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);

    const [userStats, setUserStats] = useState({
        totalUsers: 0,
        adminUsers: 0,
        regularUsers: 0,
        newUsers: 0
    });

    useEffect(() => {
        fetchUsers();
        fetchUserStats();
    }, []);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${API_BASE}api/auth/users?limit=100`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            setUsers(data.users || []);
        } catch (err) {
            toast.error("Failed to load users");
        } finally {
            setLoading(false);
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

    const [showInviteModal, setShowInviteModal] = useState(false);
    const [inviteEmail, setInviteEmail] = useState("");
    const [emailError, setEmailError] = useState(null);
    const [emailTouched, setEmailTouched] = useState(false);

    const handleInviteAgent = async (e) => {
        e.preventDefault();

        // Validate email
        const error = validators.required(inviteEmail, 'Email') || validators.email(inviteEmail);
        if (error) {
            setEmailError(error);
            setEmailTouched(true);
            return;
        }

        try {
            const res = await fetch(`${API_BASE}api/agents/invite`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ email: inviteEmail })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);

            toast.success("Invitation sent successfully");
            setShowInviteModal(false);
            setInviteEmail("");
        } catch (err) {
            toast.error(err.message || "Failed to invite agent");
        }
    };

    const handleDeleteUser = async (userId) => {
        if (!window.confirm("Delete this user permanently?")) return;

        try {
            const res = await fetch(`${API_BASE}api/auth/users/${userId}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` }
            });
            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.message);
            }
            toast.success("User deleted");
            fetchUsers();
            fetchUserStats();
        } catch (err) {
            toast.error(err.message || "Failed to delete user");
        }
    };

    const handleUpdateUserRole = async (userId, newRole) => {
        try {
            const res = await fetch(`${API_BASE}api/auth/users/${userId}/role`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ role: newRole })
            });
            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.message);
            }
            toast.success("User role updated");
            fetchUsers();
            fetchUserStats();
        } catch (err) {
            toast.error(err.message || "Failed to update role");
        }
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Manage Users</h1>
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => setShowInviteModal(true)}
                        className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                    >
                        Invite Agent
                    </button>
                    <div className="flex gap-2 text-sm">
                        <span className="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full">
                            {userStats.totalUsers} Total
                        </span>
                        <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full">
                            {userStats.regularUsers} Users
                        </span>
                        <span className="bg-purple-100 text-purple-700 px-3 py-1 rounded-full">
                            {userStats.adminUsers} Admins
                        </span>
                    </div>
                </div>
            </div>

            {loading ? (
                <div className="flex justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-blue-500"></div>
                </div>
            ) : (
                <div className="bg-white rounded-xl shadow overflow-hidden">
                    <table className="w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">User</th>
                                <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Email</th>
                                <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Role</th>
                                <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Joined</th>
                                <th className="text-right px-6 py-4 text-sm font-medium text-gray-500">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {users.map((user) => (
                                <tr key={user._id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold">
                                                {user.name?.charAt(0).toUpperCase() || "U"}
                                            </div>
                                            <span className="font-medium">{user.name}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-gray-600">{user.email}</td>
                                    <td className="px-6 py-4">
                                        <select
                                            value={user.role}
                                            onChange={(e) => handleUpdateUserRole(user._id, e.target.value)}
                                            className={`px-2 py-1 rounded text-xs font-medium border-0 cursor-pointer ${user.role === "admin" ? "bg-purple-100 text-purple-700" :
                                                user.role === "agent" ? "bg-green-100 text-green-700" :
                                                    "bg-blue-100 text-blue-700"
                                                }`}
                                        >
                                            <option value="user">User</option>
                                            <option value="admin">Admin</option>
                                            <option value="agent">Agent</option>
                                        </select>
                                    </td>
                                    <td className="px-6 py-4 text-gray-500 text-sm">
                                        {new Date(user.createdAt).toLocaleDateString()}
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex justify-end">
                                            <button
                                                onClick={() => handleDeleteUser(user._id)}
                                                className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                                                title="Delete User"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {showInviteModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-6 w-full max-w-md">
                        <h2 className="text-xl font-bold mb-4">Invite New Agent</h2>
                        <form onSubmit={handleInviteAgent}>
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Email Address <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="email"
                                    value={inviteEmail}
                                    onChange={(e) => {
                                        setInviteEmail(e.target.value);
                                        if (emailTouched) {
                                            setEmailError(validators.email(e.target.value));
                                        }
                                    }}
                                    onBlur={() => {
                                        setEmailTouched(true);
                                        setEmailError(validators.required(inviteEmail, 'Email') || validators.email(inviteEmail));
                                    }}
                                    className={`w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 transition ${emailError && emailTouched
                                            ? 'border-red-500 focus:ring-red-500'
                                            : emailTouched && !emailError
                                                ? 'border-green-500 focus:ring-green-500'
                                                : 'border-gray-300 focus:ring-blue-500'
                                        }`}
                                    placeholder="agent@example.com"
                                />
                                {emailError && emailTouched && (
                                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                        <AlertCircle size={12} /> {emailError}
                                    </p>
                                )}
                            </div>
                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowInviteModal(false);
                                        setInviteEmail("");
                                        setEmailError(null);
                                        setEmailTouched(false);
                                    }}
                                    className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-md"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                                >
                                    Send Invitation
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
