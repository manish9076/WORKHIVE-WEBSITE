// src/pages/admin/AdminAgents.jsx
import React, { useState, useEffect } from "react";
import { Trash2, Send, UserPlus, Copy, Check, AlertCircle, RotateCcw, UserX } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { validators } from "../../utils/validation";

const API_BASE = import.meta.env.VITE_SERVER_ROUTE || "http://localhost:8800/";

export default function AdminAgents() {
    const { token } = useAuth();
    const [agents, setAgents] = useState([]);
    const [invitations, setInvitations] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showInviteModal, setShowInviteModal] = useState(false);
    const [inviteEmail, setInviteEmail] = useState("");
    const [emailError, setEmailError] = useState(null);
    const [emailTouched, setEmailTouched] = useState(false);
    const [copiedLink, setCopiedLink] = useState(null);
    const [showInactive, setShowInactive] = useState(false);
    const [confirmRemove, setConfirmRemove] = useState(null);

    useEffect(() => {
        fetchAgents();
    }, []);

    const fetchAgents = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${API_BASE}api/agents/list`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            if (res.ok) {
                setAgents(data.agents || []);
                setInvitations(data.pendingInvitations || []);
            }
        } catch (err) {
            toast.error("Failed to load agents");
        } finally {
            setLoading(false);
        }
    };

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
            fetchAgents();
        } catch (err) {
            toast.error(err.message || "Failed to invite agent");
        }
    };

    const copyInviteLink = async (invitation) => {
        const link = `${window.location.origin}/agent/register?token=${invitation.token}`;
        try {
            await navigator.clipboard.writeText(link);
            setCopiedLink(invitation._id);
            toast.success("Link copied to clipboard");
            setTimeout(() => setCopiedLink(null), 2000);
        } catch (err) {
            toast.error("Failed to copy link");
        }
    };

    const handleRemoveAgent = async (agentId) => {
        try {
            const res = await fetch(`${API_BASE}api/agents/${agentId}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);

            toast.success("Agent removed successfully");
            setConfirmRemove(null);
            fetchAgents();
        } catch (err) {
            toast.error(err.message || "Failed to remove agent");
        }
    };

    const handleRestoreAgent = async (agentId) => {
        try {
            const res = await fetch(`${API_BASE}api/agents/${agentId}/restore`, {
                method: "PATCH",
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);

            toast.success("Agent restored successfully");
            fetchAgents();
        } catch (err) {
            toast.error(err.message || "Failed to restore agent");
        }
    };

    const activeAgents = agents.filter(a => a.status !== 'inactive');
    const inactiveAgents = agents.filter(a => a.status === 'inactive');

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Manage Agents</h1>
                <button
                    onClick={() => setShowInviteModal(true)}
                    className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                    <UserPlus className="w-4 h-4" />
                    Invite Agent
                </button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                <div className="bg-white rounded-xl p-6 shadow-sm">
                    <p className="text-gray-500 text-sm">Active Agents</p>
                    <p className="text-3xl font-bold text-blue-600">{activeAgents.length}</p>
                </div>
                <div className="bg-white rounded-xl p-6 shadow-sm">
                    <p className="text-gray-500 text-sm">Removed Agents</p>
                    <p className="text-3xl font-bold text-red-600">{inactiveAgents.length}</p>
                </div>
                <div className="bg-white rounded-xl p-6 shadow-sm">
                    <p className="text-gray-500 text-sm">Pending Invitations</p>
                    <p className="text-3xl font-bold text-yellow-600">{invitations.length}</p>
                </div>
                <div className="bg-white rounded-xl p-6 shadow-sm">
                    <p className="text-gray-500 text-sm">Total Onboarded Providers</p>
                    <p className="text-3xl font-bold text-green-600">
                        {activeAgents.reduce((sum, a) => sum + (a.onboardedCount || 0), 0)}
                    </p>
                </div>
            </div>

            {/* Pending Invitations */}
            {invitations.length > 0 && (
                <div className="bg-white rounded-xl shadow-sm mb-6">
                    <div className="p-6 border-b">
                        <h2 className="text-lg font-semibold">Pending Invitations</h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Email</th>
                                    <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Invited</th>
                                    <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Expires</th>
                                    <th className="text-right px-6 py-4 text-sm font-medium text-gray-500">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {invitations.map((inv) => (
                                    <tr key={inv._id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 text-gray-800">{inv.email}</td>
                                        <td className="px-6 py-4 text-gray-500 text-sm">
                                            {new Date(inv.createdAt).toLocaleDateString()}
                                        </td>
                                        <td className="px-6 py-4 text-gray-500 text-sm">
                                            {new Date(inv.expiresAt).toLocaleDateString()}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => copyInviteLink(inv)}
                                                    className="flex items-center gap-1 px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                                                >
                                                    {copiedLink === inv._id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                                                    {copiedLink === inv._id ? 'Copied' : 'Copy Link'}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Agents List */}
            {loading ? (
                <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto"></div>
                </div>
            ) : (
                <>
                    {/* Active Agents */}
                    <div className="bg-white rounded-xl shadow-sm mb-6">
                        <div className="p-6 border-b">
                            <h2 className="text-lg font-semibold">Active Agents</h2>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Agent</th>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Email</th>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Onboarded</th>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Joined</th>
                                        <th className="text-right px-6 py-4 text-sm font-medium text-gray-500">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {activeAgents.length === 0 ? (
                                        <tr>
                                            <td colSpan="5" className="px-6 py-8 text-center text-gray-500">
                                                No active agents. Invite your first agent to get started.
                                            </td>
                                        </tr>
                                    ) : (
                                        activeAgents.map((agent) => (
                                            <tr key={agent._id} className="hover:bg-gray-50">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-teal-600 rounded-full flex items-center justify-center text-white font-semibold">
                                                            {agent.name?.charAt(0).toUpperCase() || "A"}
                                                        </div>
                                                        <span className="font-medium">{agent.name}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-gray-600">{agent.email}</td>
                                                <td className="px-6 py-4">
                                                    <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                                                        {agent.onboardedCount || 0} providers
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-gray-500 text-sm">
                                                    {new Date(agent.createdAt).toLocaleDateString()}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex justify-end">
                                                        <button
                                                            onClick={() => setConfirmRemove(agent)}
                                                            className="flex items-center gap-1 px-3 py-1 text-sm text-red-600 hover:bg-red-50 rounded transition"
                                                            title="Remove agent"
                                                        >
                                                            <UserX className="w-4 h-4" />
                                                            Remove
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

                    {/* Removed Agents (Collapsible) */}
                    {inactiveAgents.length > 0 && (
                        <div className="bg-white rounded-xl shadow-sm">
                            <button
                                onClick={() => setShowInactive(!showInactive)}
                                className="w-full p-6 border-b flex justify-between items-center hover:bg-gray-50 transition"
                            >
                                <h2 className="text-lg font-semibold text-gray-600">
                                    Removed Agents ({inactiveAgents.length})
                                </h2>
                                <span className="text-gray-400">{showInactive ? '▲' : '▼'}</span>
                            </button>
                            {showInactive && (
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="bg-gray-50">
                                            <tr>
                                                <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Agent</th>
                                                <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Email</th>
                                                <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Onboarded</th>
                                                <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Joined</th>
                                                <th className="text-right px-6 py-4 text-sm font-medium text-gray-500">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {inactiveAgents.map((agent) => (
                                                <tr key={agent._id} className="hover:bg-gray-50 bg-gray-50/50">
                                                    <td className="px-6 py-4">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-10 h-10 bg-gradient-to-br from-gray-400 to-gray-500 rounded-full flex items-center justify-center text-white font-semibold">
                                                                {agent.name?.charAt(0).toUpperCase() || "A"}
                                                            </div>
                                                            <div>
                                                                <span className="font-medium text-gray-500">{agent.name}</span>
                                                                <span className="ml-2 px-2 py-0.5 bg-red-100 text-red-600 rounded text-xs">Removed</span>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 text-gray-500">{agent.email}</td>
                                                    <td className="px-6 py-4">
                                                        <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-sm font-medium">
                                                            {agent.onboardedCount || 0} providers
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 text-gray-500 text-sm">
                                                        {new Date(agent.createdAt).toLocaleDateString()}
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <div className="flex justify-end">
                                                            <button
                                                                onClick={() => handleRestoreAgent(agent._id)}
                                                                className="flex items-center gap-1 px-3 py-1 text-sm text-green-600 hover:bg-green-50 rounded transition"
                                                                title="Restore agent"
                                                            >
                                                                <RotateCcw className="w-4 h-4" />
                                                                Restore
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    )}
                </>
            )}

            {/* Invite Modal */}
            {showInviteModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-6 w-full max-w-md">
                        <h2 className="text-xl font-bold mb-4">Invite New Agent</h2>
                        <p className="text-gray-600 text-sm mb-4">
                            Enter the email address of the person you want to invite as an agent. They will receive an invitation link to register.
                        </p>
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
                                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                                >
                                    <Send className="w-4 h-4" />
                                    Send Invitation
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Remove Confirmation Modal */}
            {confirmRemove && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-6 w-full max-w-md">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                                <UserX className="w-6 h-6 text-red-600" />
                            </div>
                            <h2 className="text-xl font-bold">Remove Agent</h2>
                        </div>
                        <p className="text-gray-600 mb-2">
                            Are you sure you want to remove <strong>{confirmRemove.name}</strong>?
                        </p>
                        <p className="text-sm text-gray-500 mb-4 bg-yellow-50 p-3 rounded-lg border border-yellow-200">
                            <strong>Note:</strong> The agent will no longer be able to log in, but all their submitted requirements will be preserved. You can restore this agent later if needed.
                        </p>
                        <div className="flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setConfirmRemove(null)}
                                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-md"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => handleRemoveAgent(confirmRemove._id)}
                                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
                            >
                                <UserX className="w-4 h-4" />
                                Remove Agent
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
