// src/components/ServiceDetailPopup.jsx

import React, { useEffect, useState } from "react";
import {
    X,
    Clock,
    Shield,
    Star,
    Check,
    Plus,
    Minus,
    ShoppingCart,
    Loader2
} from "lucide-react";
import toast from "react-hot-toast";

const API_BASE = import.meta.env.VITE_SERVER_ROUTE || "http://localhost:8800/";

export default function ServiceDetailPopup({ serviceId, onClose }) {
    const [service, setService] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedSubServices, setSelectedSubServices] = useState({});
    const [expandedSubService, setExpandedSubService] = useState(null);

    useEffect(() => {
        const fetchService = async () => {
            try {
                const res = await fetch(`${API_BASE}api/services/${serviceId}`);
                if (!res.ok) throw new Error("Service not found");
                const data = await res.json();
                setService(data);
            } catch (err) {
                console.error("Error fetching service:", err);
                toast.error("Failed to load service details");
                onClose();
            } finally {
                setLoading(false);
            }
        };
        if (serviceId) {
            fetchService();
        }
    }, [serviceId, onClose]);

    // Prevent body scroll when popup is open
    useEffect(() => {
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, []);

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
        window.dispatchEvent(new Event("cartUpdated"));

        toast.success(`${getSelectedCount()} item(s) added to cart!`);
        setSelectedSubServices({});
        onClose();
    };

    if (loading) {
        return (
            <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
                <div className="bg-white rounded-xl p-8">
                    <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
                </div>
            </div>
        );
    }

    if (!service) return null;

    const isPermanent = service.serviceType === "permanent";
    const primaryColor = isPermanent ? "green" : "blue";

    return (
        <div
            className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4"
            onClick={(e) => e.target === e.currentTarget && onClose()}
        >
            <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
                {/* Header */}
                <div className={`bg-gradient-to-r ${isPermanent ? 'from-green-600 to-green-700' : 'from-blue-600 to-blue-700'} text-white p-6 relative`}>
                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 p-2 hover:bg-white/20 rounded-full transition"
                    >
                        <X className="w-6 h-6" />
                    </button>

                    <div className="flex gap-5">
                        {/* Service Image */}
                        <div className="w-32 h-32 rounded-xl overflow-hidden bg-white/10 flex-shrink-0">
                            {service.image ? (
                                <img
                                    src={service.image}
                                    alt={service.title}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                    <span className="text-4xl">🛠️</span>
                                </div>
                            )}
                        </div>

                        {/* Service Info */}
                        <div className="flex-1 min-w-0">
                            <span className={`inline-block text-xs font-medium bg-white/20 px-2 py-1 rounded-full mb-2`}>
                                {service.category?.name}
                            </span>
                            <h2 className="text-2xl font-bold mb-2 truncate">{service.title}</h2>
                            <p className="text-white/80 text-sm line-clamp-2">{service.description}</p>

                            <div className="flex items-center gap-4 mt-3 text-sm">
                                {service.rating > 0 && (
                                    <div className="flex items-center gap-1">
                                        <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                                        <span className="font-semibold">{service.rating.toFixed(1)}</span>
                                    </div>
                                )}
                                <span className="font-semibold">Starting ₹{service.basePrice}</span>
                            </div>

                            {/* Permanent details */}
                            {isPermanent && service.permanentDetails && (
                                <div className="mt-2 flex flex-wrap gap-2">
                                    {service.permanentDetails.workingHoursPerDay && (
                                        <span className="bg-white/20 px-2 py-0.5 rounded-full text-xs">
                                            {service.permanentDetails.workingHoursPerDay} hrs/day
                                        </span>
                                    )}
                                    {service.permanentDetails.experienceRequired && (
                                        <span className="bg-white/20 px-2 py-0.5 rounded-full text-xs">
                                            Exp: {service.permanentDetails.experienceRequired}
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto">
                    <div className="p-6">
                        <h3 className="text-lg font-semibold mb-4">
                            {isPermanent ? "Hiring Options" : "Select Services"}
                        </h3>

                        <div className="space-y-3">
                            {service.subServices
                                .filter((sub) => sub.isActive)
                                .sort((a, b) => (a.order || 0) - (b.order || 0))
                                .map((sub) => {
                                    const isSelected = selectedSubServices[sub._id] > 0;
                                    const isExpanded = expandedSubService === sub._id;

                                    return (
                                        <div
                                            key={sub._id}
                                            className={`bg-gray-50 rounded-xl border-2 transition ${isSelected
                                                    ? isPermanent ? 'border-green-500 bg-green-50' : 'border-blue-500 bg-blue-50'
                                                    : 'border-transparent'
                                                }`}
                                        >
                                            <div className="p-4">
                                                <div className="flex items-start justify-between gap-4">
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                                                            <h4 className="font-semibold text-gray-800">{sub.name}</h4>
                                                            {sub.isPopular && (
                                                                <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">
                                                                    Popular
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-sm text-gray-600 mb-2">{sub.description}</p>

                                                        <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
                                                            {sub.duration && (
                                                                <span className="flex items-center gap-1">
                                                                    <Clock className="w-3 h-3" />
                                                                    {sub.duration}
                                                                </span>
                                                            )}
                                                            {sub.warranty && (
                                                                <span className="flex items-center gap-1">
                                                                    <Shield className="w-3 h-3" />
                                                                    {sub.warranty}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div className="text-right flex-shrink-0">
                                                        <div className="mb-2">
                                                            {sub.discountPrice ? (
                                                                <div className="flex flex-col items-end">
                                                                    <span className="text-gray-400 line-through text-xs">
                                                                        ₹{sub.price}
                                                                    </span>
                                                                    <span className={`text-lg font-bold ${isPermanent ? 'text-green-600' : 'text-blue-600'}`}>
                                                                        ₹{sub.discountPrice}
                                                                    </span>
                                                                </div>
                                                            ) : (
                                                                <span className={`text-lg font-bold ${isPermanent ? 'text-green-600' : 'text-blue-600'}`}>
                                                                    ₹{sub.price}
                                                                </span>
                                                            )}
                                                        </div>

                                                        {/* Add/Remove Controls */}
                                                        {isSelected ? (
                                                            <div className="flex items-center gap-2">
                                                                <button
                                                                    onClick={() => updateQuantity(sub._id, -1)}
                                                                    className={`w-7 h-7 rounded-full ${isPermanent ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'} flex items-center justify-center`}
                                                                >
                                                                    <Minus className="w-4 h-4" />
                                                                </button>
                                                                <span className="font-semibold w-6 text-center">
                                                                    {selectedSubServices[sub._id]}
                                                                </span>
                                                                <button
                                                                    onClick={() => updateQuantity(sub._id, 1)}
                                                                    className={`w-7 h-7 rounded-full ${isPermanent ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'} flex items-center justify-center`}
                                                                >
                                                                    <Plus className="w-4 h-4" />
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <button
                                                                onClick={() => toggleSubService(sub._id)}
                                                                className={`px-4 py-1.5 ${isPermanent ? 'bg-green-600 hover:bg-green-700' : 'bg-blue-600 hover:bg-blue-700'} text-white rounded-lg text-sm font-medium transition`}
                                                            >
                                                                Add
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Expandable details */}
                                                {sub.includes?.length > 0 && (
                                                    <>
                                                        <button
                                                            onClick={() => setExpandedSubService(isExpanded ? null : sub._id)}
                                                            className={`mt-2 text-xs ${isPermanent ? 'text-green-600' : 'text-blue-600'} font-medium`}
                                                        >
                                                            {isExpanded ? "Hide details ↑" : "View details ↓"}
                                                        </button>

                                                        {isExpanded && (
                                                            <div className="mt-2 pt-2 border-t border-gray-200">
                                                                <h5 className="text-xs font-medium text-gray-700 mb-1">
                                                                    What's included:
                                                                </h5>
                                                                <ul className="grid grid-cols-2 gap-1">
                                                                    {sub.includes.map((item, idx) => (
                                                                        <li key={idx} className="flex items-center text-xs text-gray-600">
                                                                            <Check className="w-3 h-3 text-green-500 mr-1 flex-shrink-0" />
                                                                            {item}
                                                                        </li>
                                                                    ))}
                                                                </ul>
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
                </div>

                {/* Footer - Cart Summary */}
                <div className="border-t bg-gray-50 p-4">
                    <div className="flex items-center justify-between">
                        <div>
                            {getSelectedCount() > 0 ? (
                                <div>
                                    <span className="text-sm text-gray-600">{getSelectedCount()} item(s) selected</span>
                                    <div className={`text-xl font-bold ${isPermanent ? 'text-green-600' : 'text-blue-600'}`}>
                                        ₹{getTotalPrice()}
                                    </div>
                                </div>
                            ) : (
                                <span className="text-gray-500">Select services to continue</span>
                            )}
                        </div>

                        <button
                            onClick={handleAddToCart}
                            disabled={getSelectedCount() === 0}
                            className={`px-6 py-3 rounded-xl font-semibold flex items-center gap-2 transition ${getSelectedCount() === 0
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
    );
}
