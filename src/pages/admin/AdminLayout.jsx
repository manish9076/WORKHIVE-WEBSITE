// src/pages/admin/AdminLayout.jsx
import React from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
    LayoutDashboard,
    Package,
    Plus,
    FolderOpen,
    ShoppingCart,
    Users,
    LogOut,
    Briefcase,
    CreditCard,
    UserPlus,
    FileText
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export default function AdminLayout() {
    const navigate = useNavigate();
    const { logout } = useAuth();

    const handleLogout = async () => {
        await logout();
        navigate("/");
    };

    const navItems = [
        { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
        { to: "/admin/services", label: "Manage Services", icon: Package },
        { to: "/admin/add-service", label: "Add Service", icon: Plus },
        { to: "/admin/categories", label: "Categories", icon: FolderOpen },
        { to: "/admin/orders", label: "Orders", icon: ShoppingCart },
        { to: "/admin/requirements", label: "Requirements", icon: FileText },
        { to: "/admin/payments", label: "Payments", icon: CreditCard },
        { to: "/admin/users", label: "Users", icon: Users },
        { to: "/admin/agents", label: "Agents", icon: UserPlus },
        { to: "/admin/workseekers", label: "Work Seekers", icon: Briefcase },
    ];

    return (
        <div className="flex min-h-screen bg-gray-100 pt-16">
            {/* Sidebar */}
            <div className="w-64 bg-white shadow-lg fixed h-full">
                <div className="p-6 border-b">
                    <h2 className="text-xl font-bold text-gray-800">Admin Panel</h2>
                </div>
                <nav className="p-4 space-y-2">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.end}
                            className={({ isActive }) =>
                                `w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition ${isActive
                                    ? "bg-blue-600 text-white"
                                    : "text-gray-600 hover:bg-gray-100"
                                }`
                            }
                        >
                            <item.icon className="w-5 h-5" />
                            {item.label}
                        </NavLink>
                    ))}
                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium text-red-600 hover:bg-red-50 transition mt-8"
                    >
                        <LogOut className="w-5 h-5" />
                        Logout
                    </button>
                </nav>
            </div>

            {/* Main Content */}
            <div className="flex-1 ml-64 p-8">
                <Outlet />
            </div>
        </div>
    );
}
