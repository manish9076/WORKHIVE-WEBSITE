// src/pages/ServiceDetail.jsx

import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    Clock,
    Shield,
    Star,
    Check,
    X,
    Plus,
    Minus,
    ShoppingCart
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

const API_BASE = import.meta.env.VITE_SERVER_ROUTE || "http://localhost:8800/";

export default function ServiceDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { isAuthenticated } = useAuth();

    const [service, setService] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedSubServices, setSelectedSubServices] = useState({});
    const [expandedSubService, setExpandedSubService] = useState(null);

    useEffect(() => {
        const fetchService = async () => {
            try {
                const res = await fetch(`${API_BASE}api/services/${id}`);
                if (!res.ok) throw new Error("Service not found");
                const data = await res.json();
                setService(data);
            } catch (err) {
                console.error("Error fetching service:", err);
                toast.error("Service not found");
                navigate(-1);
            } finally {
                setLoading(false);
            }
        };
        fetchService();
    }, [id, navigate]);

    const toggleSubService = (subId) => {
        setSelectedSubServices((prev) => {
            const current = prev[subId] || 0;
            if (current === 0) {
                return { ...prev, [subId]: 1 };
            } else {
                const { [subId]: _, ...rest } = prev;
                return rest;
            }
        });
    };

    const updateQuantity = (subId, delta) => {
        setSelectedSubServices((prev) => {
            const current = prev[subId] || 0;
            const newQty = Math.max(0, current + delta);
            if (newQty === 0) {
                const { [subId]: _, ...rest } = prev;
                return rest;
            }
            return { ...prev, [subId]: newQty };
        });
    };

    const getTotalPrice = () => {
        if (!service) return 0;
        return Object.entries(selectedSubServices).reduce((total, [subId, qty]) => {
            const sub = service.subServices.find((s) => s._id === subId);
            if (sub) {
                const price = sub.discountPrice || sub.price;
                return total + price * qty;
            }
            return total;
        }, 0);
    };

    const getSelectedCount = () => {
        return Object.values(selectedSubServices).reduce((sum, qty) => sum + qty, 0);
    };

    const handleAddToCart = () => {
        if (getSelectedCount() === 0) {
            toast.error("Please select at least one service option");
            return;
        }

        // Store in localStorage
        const cartItems = JSON.parse(localStorage.getItem("workhive_cart") || "[]");

        Object.entries(selectedSubServices).forEach(([subId, qty]) => {
            const sub = service.subServices.find((s) => s._id === subId);
            if (sub && qty > 0) {
                const existingIndex = cartItems.findIndex(
                    (item) => item.serviceId === service._id && item.subServiceId === subId
                );

                if (existingIndex >= 0) {
                    cartItems[existingIndex].quantity += qty;
                } else {
                    cartItems.push({
                        serviceId: service._id,
                        serviceTitle: service.title,
                        subServiceId: subId,
                        subServiceName: sub.name,
                        price: sub.price,
                        discountPrice: sub.discountPrice,
                        quantity: qty,
                        duration: sub.duration,
                        warranty: sub.warranty,
                        image: service.image,
                    });
                }
            }
        });

        localStorage.setItem("workhive_cart", JSON.stringify(cartItems));

        // Dispatch custom event so Navbar updates
        window.dispatchEvent(new Event("cartUpdated"));

        toast.success(`${getSelectedCount()} item(s) added to cart!`);
        setSelectedSubServices({});
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center pt-20">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
        );
    }

    if (!service) {
        return (
            <div className="min-h-screen flex items-center justify-center pt-20">
                <p className="text-gray-500">Service not found</p>
            </div>
        );
    }

    const isPermanent = service.serviceType === "permanent";

    return (
        <div className="min-h-screen bg-gray-50 pt-20">
            {/* Back Button */}
            <div className="max-w-6xl mx-auto px-6 py-4">
                <button
                    onClick={() => navigate(-1)}
                    className="flex items-center text-gray-600 hover:text-gray-800 transition"
                >
                    <ArrowLeft className="w-5 h-5 mr-2" />
                    Back
                </button>
            </div>

            {/* Service Header */}
            <div className={`${isPermanent ? 'bg-gradient-to-r from-green-600 to-green-800' : 'bg-gradient-to-r from-blue-600 to-blue-800'} text-white py-8`}>
                <div className="max-w-6xl mx-auto px-6">
                    <div className="flex flex-col md:flex-row gap-6">
                        {/* Service Image */}
                        <div className="w-full md:w-1/3">
                            <div className="aspect-video rounded-lg overflow-hidden bg-white/10">
                                {service.image ? (
                                    <img
                                        src={service.image}
                                        alt={service.title}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                        <span className="text-6xl">🛠️</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Service Info */}
                        <div className="flex-1">
                            <span className={`inline-block text-sm font-medium ${isPermanent ? 'bg-green-500' : 'bg-blue-500'} px-3 py-1 rounded-full mb-3`}>
                                {service.category?.name}
                            </span>
                            <h1 className="text-3xl font-bold mb-3">{service.title}</h1>
                            <p className="text-white/80 mb-4">{service.description}</p>

                            <div className="flex items-center gap-6">
                                {service.rating > 0 && (
                                    <div className="flex items-center gap-1">
                                        <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                                        <span className="font-semibold">{service.rating.toFixed(1)}</span>
                                        <span className="text-white/70">({service.reviewCount} reviews)</span>
                                    </div>
                                )}
                                <div className="flex items-center gap-1">
                                    <Clock className="w-5 h-5" />
                                    <span>Same day service</span>
                                </div>
                            </div>

                            {/* Permanent service details */}
                            {isPermanent && service.permanentDetails && (
                                <div className="mt-4 flex flex-wrap gap-4">
                                    {service.permanentDetails.workingHoursPerDay && (
                                        <span className="bg-white/20 px-3 py-1 rounded-full text-sm">
                                            {service.permanentDetails.workingHoursPerDay} hrs/day
                                        </span>
                                    )}
                                    {service.permanentDetails.experienceRequired && (
                                        <span className="bg-white/20 px-3 py-1 rounded-full text-sm">
                                            Exp: {service.permanentDetails.experienceRequired}
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Sub-services / Options */}
            <div className="max-w-6xl mx-auto px-6 py-8">
                <div className="grid md:grid-cols-3 gap-8">
                    {/* Sub-services List */}
                    <div className="md:col-span-2">
                        <h2 className="text-xl font-semibold mb-6">
                            {isPermanent ? "Hiring Options" : "Select Services"}
                        </h2>

                        <div className="space-y-4">
                            {service.subServices
                                .filter((sub) => sub.isActive)
                                .sort((a, b) => a.order - b.order)
                                .map((sub) => {
                                    const isSelected = selectedSubServices[sub._id] > 0;
                                    const isExpanded = expandedSubService === sub._id;

                                    return (
                                        <div
                                            key={sub._id}
                                            className={`bg-white rounded-xl border-2 transition ${isSelected ? (isPermanent ? 'border-green-500' : 'border-blue-500') : 'border-gray-200'
                                                }`}
                                        >
                                            <div className="p-4">
                                                <div className="flex items-start justify-between">
                                                    <div className="flex-1">
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <h3 className="font-semibold text-gray-800">{sub.name}</h3>
                                                            {sub.isPopular && (
                                                                <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">
                                                                    Popular
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-sm text-gray-600 mb-2">{sub.description}</p>

                                                        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
                                                            {sub.duration && (
                                                                <span className="flex items-center gap-1">
                                                                    <Clock className="w-4 h-4" />
                                                                    {sub.duration}
                                                                </span>
                                                            )}
                                                            {sub.warranty && (
                                                                <span className="flex items-center gap-1">
                                                                    <Shield className="w-4 h-4" />
                                                                    {sub.warranty}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div className="text-right ml-4">
                                                        <div className="mb-2">
                                                            {sub.discountPrice ? (
                                                                <>
                                                                    <span className="text-gray-400 line-through text-sm">
                                                                        ₹{sub.price}
                                                                    </span>
                                                                    <span className={`text-xl font-bold ${isPermanent ? 'text-green-600' : 'text-blue-600'} ml-2`}>
                                                                        ₹{sub.discountPrice}
                                                                    </span>
                                                                </>
                                                            ) : (
                                                                <span className={`text-xl font-bold ${isPermanent ? 'text-green-600' : 'text-blue-600'}`}>
                                                                    ₹{sub.price}
                                                                </span>
                                                            )}
                                                        </div>

                                                        {/* Add/Remove Controls */}
                                                        {isSelected ? (
                                                            <div className="flex items-center gap-2">
                                                                <button
                                                                    onClick={() => updateQuantity(sub._id, -1)}
                                                                    className={`w-8 h-8 rounded-full ${isPermanent ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'} flex items-center justify-center`}
                                                                >
                                                                    <Minus className="w-4 h-4" />
                                                                </button>
                                                                <span className="font-semibold w-8 text-center">
                                                                    {selectedSubServices[sub._id]}
                                                                </span>
                                                                <button
                                                                    onClick={() => updateQuantity(sub._id, 1)}
                                                                    className={`w-8 h-8 rounded-full ${isPermanent ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'} flex items-center justify-center`}
                                                                >
                                                                    <Plus className="w-4 h-4" />
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <button
                                                                onClick={() => toggleSubService(sub._id)}
                                                                className={`px-4 py-2 ${isPermanent ? 'bg-green-600 hover:bg-green-700' : 'bg-blue-600 hover:bg-blue-700'} text-white rounded-lg text-sm font-medium transition`}
                                                            >
                                                                Add
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Expandable details */}
                                                {(sub.includes?.length > 0 || sub.excludes?.length > 0) && (
                                                    <>
                                                        <button
                                                            onClick={() => setExpandedSubService(isExpanded ? null : sub._id)}
                                                            className={`mt-3 text-sm ${isPermanent ? 'text-green-600' : 'text-blue-600'} font-medium`}
                                                        >
                                                            {isExpanded ? "Hide details" : "View details"}
                                                        </button>

                                                        {isExpanded && (
                                                            <div className="mt-3 pt-3 border-t border-gray-100 grid md:grid-cols-2 gap-4">
                                                                {sub.includes?.length > 0 && (
                                                                    <div>
                                                                        <h4 className="text-sm font-medium text-gray-700 mb-2">
                                                                            What's included:
                                                                        </h4>
                                                                        <ul className="space-y-1">
                                                                            {sub.includes.map((item, idx) => (
                                                                                <li key={idx} className="flex items-center text-sm text-gray-600">
                                                                                    <Check className="w-4 h-4 text-green-500 mr-2" />
                                                                                    {item}
                                                                                </li>
                                                                            ))}
                                                                        </ul>
                                                                    </div>
                                                                )}
                                                                {sub.excludes?.length > 0 && (
                                                                    <div>
                                                                        <h4 className="text-sm font-medium text-gray-700 mb-2">
                                                                            What's not included:
                                                                        </h4>
                                                                        <ul className="space-y-1">
                                                                            {sub.excludes.map((item, idx) => (
                                                                                <li key={idx} className="flex items-center text-sm text-gray-600">
                                                                                    <X className="w-4 h-4 text-red-500 mr-2" />
                                                                                    {item}
                                                                                </li>
                                                                            ))}
                                                                        </ul>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                        </div>
                    </div>

                    {/* Cart Summary Sidebar */}
                    <div className="md:col-span-1">
                        <div className="bg-white rounded-xl shadow-lg p-6 sticky top-24">
                            <h3 className="text-lg font-semibold mb-4">Order Summary</h3>

                            {getSelectedCount() === 0 ? (
                                <p className="text-gray-500 text-sm">No services selected yet</p>
                            ) : (
                                <>
                                    <div className="space-y-3 mb-4">
                                        {Object.entries(selectedSubServices).map(([subId, qty]) => {
                                            const sub = service.subServices.find((s) => s._id === subId);
                                            if (!sub) return null;
                                            return (
                                                <div key={subId} className="flex justify-between text-sm">
                                                    <span className="text-gray-600">
                                                        {sub.name} x {qty}
                                                    </span>
                                                    <span className="font-medium">
                                                        ₹{(sub.discountPrice || sub.price) * qty}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    <div className="border-t pt-4 mb-4">
                                        <div className="flex justify-between text-lg font-semibold">
                                            <span>Total</span>
                                            <span className={isPermanent ? 'text-green-600' : 'text-blue-600'}>₹{getTotalPrice()}</span>
                                        </div>
                                    </div>
                                </>
                            )}

                            <button
                                onClick={handleAddToCart}
                                disabled={getSelectedCount() === 0}
                                className={`w-full py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition ${getSelectedCount() === 0
                                    ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                                    : isPermanent
                                        ? "bg-green-600 text-white hover:bg-green-700"
                                        : "bg-blue-600 text-white hover:bg-blue-700"
                                    }`}
                            >
                                <ShoppingCart className="w-5 h-5" />
                                Add to Cart
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
