// src/pages/admin/AdminServices.jsx
import React, { useState, useEffect } from "react";
import { Edit2, Trash2, X, AlertCircle, CheckCircle } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { validators } from "../../utils/validation";

const API_BASE = import.meta.env.VITE_SERVER_ROUTE || "http://localhost:8800/";

export default function AdminServices() {
    const { token } = useAuth();
    const [services, setServices] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(false);
    const [filterType, setFilterType] = useState("all");
    const [filterCategory, setFilterCategory] = useState("all");

    // Edit service state
    const [editingService, setEditingService] = useState(null);
    const [isEditServiceModalOpen, setIsEditServiceModalOpen] = useState(false);
    const [serviceForm, setServiceForm] = useState({
        title: "",
        description: "",
        category: "",
        serviceType: "instant",
        basePrice: "",
        tags: "",
        isFeatured: false,
    });
    const [subServices, setSubServices] = useState([]);
    const [permanentDetails, setPermanentDetails] = useState({
        salaryPerMonth: "",
        workingHoursPerDay: "",
        experienceRequired: "",
        benefits: ""
    });
    const [imagePreview, setImagePreview] = useState(null);
    const [base64Image, setBase64Image] = useState(null);
    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});

    // Validation functions
    const validateField = (field, value) => {
        switch (field) {
            case 'title':
                return validators.title(value);
            case 'description':
                return validators.description(value, 10, 500);
            case 'category':
                return validators.select(value, 'category');
            case 'basePrice':
                return validators.price(value);
            case 'tags':
                const tagsArray = value ? value.split(',').map(t => t.trim()).filter(Boolean) : [];
                if (tagsArray.length === 0) return 'At least one tag is required';
                if (tagsArray.some(t => t.length > 30)) return 'Each tag must be under 30 characters';
                return null;
            case 'salaryPerMonth':
                if (!value || isNaN(value)) return 'Salary is required';
                if (Number(value) < 1000) return 'Salary must be at least ₹1,000';
                return null;
            case 'workingHoursPerDay':
                if (!value || isNaN(value)) return 'Working hours required';
                if (Number(value) < 1 || Number(value) > 12) return 'Working hours must be 1-12';
                return null;
            default:
                return null;
        }
    };

    const handleFormChange = (field, value) => {
        setServiceForm(prev => ({ ...prev, [field]: value }));
        if (touched[field]) {
            setErrors(prev => ({ ...prev, [field]: validateField(field, value) }));
        }
    };

    const handlePermanentChange = (field, value) => {
        setPermanentDetails(prev => ({ ...prev, [field]: value }));
        if (touched[field]) {
            setErrors(prev => ({ ...prev, [field]: validateField(field, value) }));
        }
    };

    const handleBlur = (field) => {
        setTouched(prev => ({ ...prev, [field]: true }));
        const value = serviceForm[field] ?? permanentDetails[field];
        setErrors(prev => ({ ...prev, [field]: validateField(field, value) }));
    };

    const getInputClass = (field) => {
        const base = "w-full px-3 py-2 border rounded-lg focus:ring-2 transition";
        if (errors[field] && touched[field]) return `${base} border-red-500 focus:ring-red-500`;
        if (touched[field] && !errors[field]) return `${base} border-green-500 focus:ring-green-500`;
        return `${base} border-gray-300 focus:ring-blue-500`;
    };

    useEffect(() => {
        fetchServices();
        fetchCategories();
    }, []);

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

    const handleDelete = async (id) => {
        if (!window.confirm("Delete this service?")) return;
        try {
            const res = await fetch(`${API_BASE}api/services/${id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` }
            });
            if (!res.ok) throw new Error("Failed to delete");
            toast.success("Service deleted");
            fetchServices();
        } catch (err) {
            toast.error("Failed to delete service");
        }
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onloadend = () => {
            const result = reader.result;
            const sizeInMB = (result.length * 0.75) / (1024 * 1024);
            if (sizeInMB > 5) {
                toast.error("Image too large! Max 5MB allowed");
                return;
            }
            setImagePreview(result);
            setBase64Image(result);
        };
        reader.readAsDataURL(file);
    };

    const openEditServiceModal = (service) => {
        setErrors({});
        setTouched({});
        setEditingService(service);
        setServiceForm({
            title: service.title || "",
            description: service.description || "",
            category: service.category?._id || service.category || "",
            serviceType: service.serviceType || "instant",
            basePrice: service.basePrice || "",
            tags: service.tags?.join(", ") || "",
            isFeatured: service.isFeatured || false,
        });
        setSubServices(service.subServices?.map(sub => ({
            ...sub,
            includes: sub.includes?.join(", ") || ""
        })) || []);
        setPermanentDetails({
            salaryPerMonth: service.permanentDetails?.salaryPerMonth || "",
            workingHoursPerDay: service.permanentDetails?.workingHoursPerDay || "",
            experienceRequired: service.permanentDetails?.experienceRequired || "",
            benefits: service.permanentDetails?.benefits?.join(", ") || ""
        });
        setImagePreview(service.image || null);
        setBase64Image(null);
        setIsEditServiceModalOpen(true);
    };

    const handleUpdateService = async (e) => {
        e.preventDefault();
        if (!editingService) return;

        // Validate all fields
        const newErrors = {
            title: validateField('title', serviceForm.title),
            description: validateField('description', serviceForm.description),
            category: validateField('category', serviceForm.category),
            basePrice: validateField('basePrice', serviceForm.basePrice),
            tags: validateField('tags', serviceForm.tags),
        };

        if (serviceForm.serviceType === 'permanent') {
            newErrors.salaryPerMonth = validateField('salaryPerMonth', permanentDetails.salaryPerMonth);
            newErrors.workingHoursPerDay = validateField('workingHoursPerDay', permanentDetails.workingHoursPerDay);
        }

        const hasErrors = Object.values(newErrors).some(err => err !== null);
        if (hasErrors) {
            setErrors(newErrors);
            setTouched({ title: true, description: true, category: true, basePrice: true, tags: true, salaryPerMonth: true, workingHoursPerDay: true });
            toast.error('Please fix the errors in the form');
            return;
        }

        setLoading(true);
        try {
            const payload = {
                title: serviceForm.title,
                description: serviceForm.description,
                category: serviceForm.category,
                serviceType: serviceForm.serviceType,
                basePrice: Number(serviceForm.basePrice),
                tags: serviceForm.tags.split(",").map(t => t.trim()).filter(Boolean),
                isFeatured: serviceForm.isFeatured,
                subServices: subServices.map(sub => ({
                    ...sub,
                    price: Number(sub.price) || 0,
                    discountPrice: Number(sub.discountPrice) || undefined,
                    includes: typeof sub.includes === 'string'
                        ? sub.includes.split(",").map(i => i.trim()).filter(Boolean)
                        : sub.includes || []
                })),
            };

            if (serviceForm.serviceType === "permanent") {
                payload.permanentDetails = {
                    salaryPerMonth: Number(permanentDetails.salaryPerMonth) || 0,
                    workingHoursPerDay: Number(permanentDetails.workingHoursPerDay) || 8,
                    experienceRequired: permanentDetails.experienceRequired,
                    benefits: permanentDetails.benefits.split(",").map(b => b.trim()).filter(Boolean)
                };
            }

            if (base64Image) {
                payload.image = base64Image;
            }

            const res = await fetch(`${API_BASE}api/services/${editingService._id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(payload),
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.message || "Update failed");
            }

            toast.success("Service updated successfully!");
            setIsEditServiceModalOpen(false);
            setEditingService(null);
            resetForm();
            fetchServices();
        } catch (err) {
            toast.error(err.message || "Failed to update service");
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setServiceForm({
            title: "",
            description: "",
            category: "",
            serviceType: "instant",
            basePrice: "",
            tags: "",
            isFeatured: false,
        });
        setSubServices([]);
        setPermanentDetails({
            salaryPerMonth: "",
            workingHoursPerDay: "",
            experienceRequired: "",
            benefits: ""
        });
        setImagePreview(null);
        setBase64Image(null);
    };

    const addSubService = () => {
        setSubServices([...subServices, {
            name: "",
            description: "",
            price: "",
            discountPrice: "",
            duration: "",
            warranty: "",
            includes: "",
            isPopular: false
        }]);
    };

    const updateSubService = (index, field, value) => {
        const updated = [...subServices];
        updated[index][field] = value;
        setSubServices(updated);
    };

    const removeSubService = (index) => {
        setSubServices(subServices.filter((_, i) => i !== index));
    };

    const filteredServices = services.filter(service => {
        const typeMatch = filterType === "all" || service.serviceType === filterType;
        const categoryMatch = filterCategory === "all" || service.category?._id === filterCategory;
        return typeMatch && categoryMatch;
    });

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Manage Services</h1>
                <div className="flex gap-3">
                    <select
                        value={filterType}
                        onChange={(e) => setFilterType(e.target.value)}
                        className="px-3 py-2 border rounded-lg text-sm"
                    >
                        <option value="all">All Types</option>
                        <option value="instant">Instant</option>
                        <option value="permanent">Permanent</option>
                    </select>
                    <select
                        value={filterCategory}
                        onChange={(e) => setFilterCategory(e.target.value)}
                        className="px-3 py-2 border rounded-lg text-sm"
                    >
                        <option value="all">All Categories</option>
                        {categories.map(cat => (
                            <option key={cat._id} value={cat._id}>{cat.name}</option>
                        ))}
                    </select>
                </div>
            </div>

            {loading ? (
                <div className="flex justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-blue-500"></div>
                </div>
            ) : (
                <div className="grid gap-4">
                    {filteredServices.map((service) => (
                        <div key={service._id} className="bg-white p-4 rounded-xl shadow flex gap-4">
                            <img
                                src={service.image || "https://via.placeholder.com/100"}
                                alt={service.title}
                                className="w-24 h-24 object-cover rounded-lg"
                            />
                            <div className="flex-1">
                                <div className="flex justify-between">
                                    <div>
                                        <h3 className="font-semibold text-lg">{service.title}</h3>
                                        <p className="text-sm text-gray-500">
                                            {service.category?.name} • {service.serviceType}
                                        </p>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => openEditServiceModal(service)}
                                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                                        >
                                            <Edit2 className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(service._id)}
                                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                                <p className="text-gray-600 text-sm mt-1 line-clamp-2">{service.description}</p>
                                <div className="flex gap-4 mt-2 text-sm">
                                    <span className="text-green-600 font-semibold">₹{service.basePrice}</span>
                                    {service.subServices?.length > 0 && (
                                        <span className="text-gray-500">{service.subServices.length} sub-services</span>
                                    )}
                                    {service.isFeatured && (
                                        <span className="bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded text-xs">Featured</span>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Edit Service Modal */}
            {isEditServiceModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
                        <div className="sticky top-0 bg-white border-b p-4 flex justify-between items-center">
                            <h2 className="text-xl font-semibold">Edit Service</h2>
                            <button
                                onClick={() => {
                                    setIsEditServiceModalOpen(false);
                                    setEditingService(null);
                                    resetForm();
                                }}
                                className="text-gray-500 hover:bg-gray-100 p-2 rounded-lg"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleUpdateService} className="p-6 space-y-6">
                            {/* Basic Information */}
                            <div className="bg-gray-50 rounded-lg p-4">
                                <h3 className="text-lg font-semibold mb-4">Basic Information</h3>
                                <div className="grid md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Title <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            value={serviceForm.title}
                                            onChange={(e) => handleFormChange('title', e.target.value)}
                                            onBlur={() => handleBlur('title')}
                                            className={getInputClass('title')}
                                            maxLength={100}
                                        />
                                        {errors.title && touched.title && (
                                            <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                                <AlertCircle size={12} /> {errors.title}
                                            </p>
                                        )}
                                        <p className="text-xs text-gray-400 mt-1">{serviceForm.title.length}/100</p>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Category <span className="text-red-500">*</span>
                                        </label>
                                        <select
                                            value={serviceForm.category}
                                            onChange={(e) => handleFormChange('category', e.target.value)}
                                            onBlur={() => handleBlur('category')}
                                            className={getInputClass('category')}
                                        >
                                            <option value="">Select Category</option>
                                            {categories.map((cat) => (
                                                <option key={cat._id} value={cat._id}>
                                                    {cat.name} ({cat.serviceType})
                                                </option>
                                            ))}
                                        </select>
                                        {errors.category && touched.category && (
                                            <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                                <AlertCircle size={12} /> {errors.category}
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Service Type</label>
                                        <select
                                            value={serviceForm.serviceType}
                                            onChange={(e) => handleFormChange('serviceType', e.target.value)}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                        >
                                            <option value="instant">Instant Service</option>
                                            <option value="permanent">Permanent Service</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Base Price (₹) <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="number"
                                            value={serviceForm.basePrice}
                                            onChange={(e) => handleFormChange('basePrice', e.target.value)}
                                            onBlur={() => handleBlur('basePrice')}
                                            className={getInputClass('basePrice')}
                                            min="1"
                                        />
                                        {errors.basePrice && touched.basePrice && (
                                            <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                                <AlertCircle size={12} /> {errors.basePrice}
                                            </p>
                                        )}
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Description <span className="text-red-500">*</span>
                                        </label>
                                        <textarea
                                            value={serviceForm.description}
                                            onChange={(e) => handleFormChange('description', e.target.value)}
                                            onBlur={() => handleBlur('description')}
                                            className={getInputClass('description')}
                                            rows={2}
                                            maxLength={500}
                                        />
                                        {errors.description && touched.description && (
                                            <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                                <AlertCircle size={12} /> {errors.description}
                                            </p>
                                        )}
                                        <p className="text-xs text-gray-400 mt-1">{serviceForm.description.length}/500</p>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Tags <span className="text-red-500">*</span> (comma separated)
                                        </label>
                                        <input
                                            type="text"
                                            value={serviceForm.tags}
                                            onChange={(e) => handleFormChange('tags', e.target.value)}
                                            onBlur={() => handleBlur('tags')}
                                            className={getInputClass('tags')}
                                            placeholder="e.g., cleaning, home, professional"
                                        />
                                        {errors.tags && touched.tags && (
                                            <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                                <AlertCircle size={12} /> {errors.tags}
                                            </p>
                                        )}
                                    </div>
                                    <div className="flex items-center">
                                        <label className="flex items-center gap-2">
                                            <input
                                                type="checkbox"
                                                checked={serviceForm.isFeatured}
                                                onChange={(e) => setServiceForm({ ...serviceForm, isFeatured: e.target.checked })}
                                                className="w-4 h-4 text-blue-600"
                                            />
                                            <span className="text-sm text-gray-700">Featured Service</span>
                                        </label>
                                    </div>
                                </div>
                            </div>

                            {/* Image */}
                            <div className="bg-gray-50 rounded-lg p-4">
                                <h3 className="text-lg font-semibold mb-4">Service Image</h3>
                                <div className="flex items-center gap-6">
                                    {imagePreview ? (
                                        <div className="relative">
                                            <img src={imagePreview} alt="Preview" className="w-24 h-24 object-cover rounded-lg" />
                                            <button
                                                type="button"
                                                onClick={() => { setImagePreview(null); setBase64Image(null); }}
                                                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1"
                                            >
                                                <X className="w-3 h-3" />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="w-24 h-24 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center">
                                            <span className="text-gray-400 text-xs">No image</span>
                                        </div>
                                    )}
                                    <div>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleImageChange}
                                            className="hidden"
                                            id="editImageUpload"
                                        />
                                        <label
                                            htmlFor="editImageUpload"
                                            className="cursor-pointer bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300 text-sm"
                                        >
                                            Change Image
                                        </label>
                                    </div>
                                </div>
                            </div>

                            {/* Permanent Details */}
                            {serviceForm.serviceType === "permanent" && (
                                <div className="bg-gray-50 rounded-lg p-4">
                                    <h3 className="text-lg font-semibold mb-4">Permanent Service Details</h3>
                                    <div className="grid md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Monthly Salary (₹) <span className="text-red-500">*</span>
                                            </label>
                                            <input
                                                type="number"
                                                value={permanentDetails.salaryPerMonth}
                                                onChange={(e) => handlePermanentChange('salaryPerMonth', e.target.value)}
                                                onBlur={() => handleBlur('salaryPerMonth')}
                                                className={getInputClass('salaryPerMonth')}
                                                min="1000"
                                            />
                                            {errors.salaryPerMonth && touched.salaryPerMonth && (
                                                <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                                    <AlertCircle size={12} /> {errors.salaryPerMonth}
                                                </p>
                                            )}
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Working Hours/Day <span className="text-red-500">*</span>
                                            </label>
                                            <input
                                                type="number"
                                                value={permanentDetails.workingHoursPerDay}
                                                onChange={(e) => handlePermanentChange('workingHoursPerDay', e.target.value)}
                                                onBlur={() => handleBlur('workingHoursPerDay')}
                                                className={getInputClass('workingHoursPerDay')}
                                                min="1"
                                                max="12"
                                            />
                                            {errors.workingHoursPerDay && touched.workingHoursPerDay && (
                                                <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                                    <AlertCircle size={12} /> {errors.workingHoursPerDay}
                                                </p>
                                            )}
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Experience Required</label>
                                            <input
                                                type="text"
                                                value={permanentDetails.experienceRequired}
                                                onChange={(e) => setPermanentDetails({ ...permanentDetails, experienceRequired: e.target.value })}
                                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                                maxLength={50}
                                                placeholder="e.g., 1-2 years"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Benefits (comma separated)</label>
                                            <input
                                                type="text"
                                                value={permanentDetails.benefits}
                                                onChange={(e) => setPermanentDetails({ ...permanentDetails, benefits: e.target.value })}
                                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                                placeholder="e.g., Food, Transport allowance"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Sub-Services */}
                            <div className="bg-gray-50 rounded-lg p-4">
                                <div className="flex justify-between items-center mb-4">
                                    <h3 className="text-lg font-semibold">Service Options / Variants</h3>
                                    <button
                                        type="button"
                                        onClick={addSubService}
                                        className="text-blue-600 text-sm hover:underline"
                                    >
                                        + Add Option
                                    </button>
                                </div>
                                {subServices.length === 0 ? (
                                    <p className="text-gray-500 text-sm">No service options added</p>
                                ) : (
                                    <div className="space-y-4">
                                        {subServices.map((sub, index) => (
                                            <div key={index} className="border rounded-lg p-3 bg-white">
                                                <div className="flex justify-between items-start mb-3">
                                                    <span className="text-sm font-medium text-gray-600">Option {index + 1}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => removeSubService(index)}
                                                        className="text-red-500 hover:text-red-600"
                                                    >
                                                        <X className="w-4 h-4" />
                                                    </button>
                                                </div>
                                                <div className="grid md:grid-cols-3 gap-3">
                                                    <div>
                                                        <label className="block text-xs text-gray-600 mb-1">Name *</label>
                                                        <input
                                                            type="text"
                                                            value={sub.name || ""}
                                                            onChange={(e) => updateSubService(index, "name", e.target.value)}
                                                            className="w-full px-3 py-1.5 border rounded text-sm"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs text-gray-600 mb-1">Price (₹) *</label>
                                                        <input
                                                            type="number"
                                                            value={sub.price || ""}
                                                            onChange={(e) => updateSubService(index, "price", e.target.value)}
                                                            className="w-full px-3 py-1.5 border rounded text-sm"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs text-gray-600 mb-1">Discount Price</label>
                                                        <input
                                                            type="number"
                                                            value={sub.discountPrice || ""}
                                                            onChange={(e) => updateSubService(index, "discountPrice", e.target.value)}
                                                            className="w-full px-3 py-1.5 border rounded text-sm"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs text-gray-600 mb-1">Duration</label>
                                                        <input
                                                            type="text"
                                                            value={sub.duration || ""}
                                                            onChange={(e) => updateSubService(index, "duration", e.target.value)}
                                                            className="w-full px-3 py-1.5 border rounded text-sm"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs text-gray-600 mb-1">Warranty</label>
                                                        <input
                                                            type="text"
                                                            value={sub.warranty || ""}
                                                            onChange={(e) => updateSubService(index, "warranty", e.target.value)}
                                                            className="w-full px-3 py-1.5 border rounded text-sm"
                                                        />
                                                    </div>
                                                    <div className="flex items-end pb-1">
                                                        <label className="flex items-center gap-2">
                                                            <input
                                                                type="checkbox"
                                                                checked={sub.isPopular || false}
                                                                onChange={(e) => updateSubService(index, "isPopular", e.target.checked)}
                                                                className="w-4 h-4"
                                                            />
                                                            <span className="text-xs">Popular</span>
                                                        </label>
                                                    </div>
                                                    <div className="md:col-span-2">
                                                        <label className="block text-xs text-gray-600 mb-1">Description</label>
                                                        <input
                                                            type="text"
                                                            value={sub.description || ""}
                                                            onChange={(e) => updateSubService(index, "description", e.target.value)}
                                                            className="w-full px-3 py-1.5 border rounded text-sm"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs text-gray-600 mb-1">Includes (comma sep.)</label>
                                                        <input
                                                            type="text"
                                                            value={sub.includes || ""}
                                                            onChange={(e) => updateSubService(index, "includes", e.target.value)}
                                                            className="w-full px-3 py-1.5 border rounded text-sm"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Actions */}
                            <div className="flex gap-3 pt-4 border-t">
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="flex-1 bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
                                >
                                    {loading ? "Updating..." : "Update Service"}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsEditServiceModalOpen(false);
                                        setEditingService(null);
                                        resetForm();
                                    }}
                                    className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
