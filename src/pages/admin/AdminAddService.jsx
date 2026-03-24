// src/pages/admin/AdminAddService.jsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { X, Plus, AlertCircle, CheckCircle } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { validators } from "../../utils/validation";

const API_BASE = import.meta.env.VITE_SERVER_ROUTE || "http://localhost:8800/";

export default function AdminAddService() {
    const navigate = useNavigate();
    const { token } = useAuth();
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});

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
    const [permanentErrors, setPermanentErrors] = useState({});
    const [permanentTouched, setPermanentTouched] = useState({});
    const [subServiceErrors, setSubServiceErrors] = useState({});

    const [imagePreview, setImagePreview] = useState(null);
    const [base64Image, setBase64Image] = useState(null);

    useEffect(() => {
        fetchCategories();
    }, []);

    const fetchCategories = async () => {
        try {
            const res = await fetch(`${API_BASE}api/categories`);
            const data = await res.json();
            setCategories(data);
        } catch (err) {
            toast.error("Failed to load categories");
        }
    };

    const validateField = (name, value) => {
        switch (name) {
            case 'title':
                return validators.title(value, 3, 100);
            case 'category':
                return validators.select(value, 'category');
            case 'basePrice':
                return validators.required(value, 'Base price') || validators.price(value, 'Base price');
            case 'description':
                return validators.description(value, false, 1000);
            case 'tags':
                return validators.tags(value, 15);
            case 'salaryPerMonth':
                if (!value && serviceForm.serviceType === 'permanent') return 'Salary is required for permanent services';
                if (value && (isNaN(value) || Number(value) < 0)) return 'Please enter a valid salary';
                return null;
            case 'workingHoursPerDay':
                if (value && (isNaN(value) || Number(value) < 1 || Number(value) > 24)) return 'Working hours must be between 1-24';
                return null;
            case 'experienceRequired':
                if (value && value.length > 100) return 'Experience must be under 100 characters';
                return null;
            case 'benefits':
                if (value && value.length > 200) return 'Benefits must be under 200 characters';
                return null;
            default:
                return null;
        }
    };

    const validatePermanentField = (field, value) => {
        switch (field) {
            case 'salaryPerMonth':
                if (!value) return 'Monthly salary is required';
                if (isNaN(value) || Number(value) < 1000) return 'Salary must be at least ₹1,000';
                if (Number(value) > 10000000) return 'Salary seems too high';
                return null;
            case 'workingHoursPerDay':
                if (!value) return 'Working hours is required';
                if (isNaN(value) || Number(value) < 1) return 'Must be at least 1 hour';
                if (Number(value) > 12) return 'Cannot exceed 12 hours per day';
                return null;
            case 'experienceRequired':
                if (value && value.length > 100) return 'Must be under 100 characters';
                return null;
            case 'benefits':
                if (value && value.length > 200) return 'Must be under 200 characters';
                return null;
            default:
                return null;
        }
    };

    const validateSubServiceField = (field, value, index) => {
        switch (field) {
            case 'name':
                if (!value || !value.trim()) return 'Name is required';
                if (value.length < 2) return 'Name must be at least 2 characters';
                if (value.length > 100) return 'Name cannot exceed 100 characters';
                return null;
            case 'price':
                if (!value) return 'Price is required';
                if (isNaN(value) || Number(value) < 0) return 'Invalid price';
                return null;
            case 'discountPrice':
                const subService = subServices[index];
                if (value && (isNaN(value) || Number(value) < 0)) return 'Invalid discount price';
                if (value && subService?.price && Number(value) >= Number(subService.price)) return 'Discount must be less than price';
                return null;
            case 'duration':
                if (value && value.length > 50) return 'Duration too long';
                return null;
            case 'description':
                if (value && value.length > 200) return 'Description cannot exceed 200 characters';
                return null;
            default:
                return null;
        }
    };

    const handleChange = (field, value) => {
        setServiceForm(prev => ({ ...prev, [field]: value }));
        if (touched[field]) {
            setErrors(prev => ({ ...prev, [field]: validateField(field, value) }));
        }
    };

    const handleBlur = (field) => {
        setTouched(prev => ({ ...prev, [field]: true }));
        setErrors(prev => ({ ...prev, [field]: validateField(field, serviceForm[field]) }));
    };

    const handlePermanentChange = (field, value) => {
        setPermanentDetails(prev => ({ ...prev, [field]: value }));
        if (permanentTouched[field]) {
            setPermanentErrors(prev => ({ ...prev, [field]: validatePermanentField(field, value) }));
        }
    };

    const handlePermanentBlur = (field) => {
        setPermanentTouched(prev => ({ ...prev, [field]: true }));
        setPermanentErrors(prev => ({ ...prev, [field]: validatePermanentField(field, permanentDetails[field]) }));
    };

    const getPermanentInputClass = (field) => {
        const baseClass = "w-full px-4 py-2 border rounded-lg focus:ring-2 transition";
        if (permanentErrors[field] && permanentTouched[field]) {
            return `${baseClass} border-red-500 focus:ring-red-500`;
        }
        if (permanentTouched[field] && !permanentErrors[field]) {
            return `${baseClass} border-green-500 focus:ring-green-500`;
        }
        return `${baseClass} border-gray-300 focus:ring-blue-500`;
    };

    const getInputClass = (field) => {
        const baseClass = "w-full px-4 py-2 border rounded-lg focus:ring-2 transition";
        if (errors[field] && touched[field]) {
            return `${baseClass} border-red-500 focus:ring-red-500`;
        }
        if (touched[field] && !errors[field]) {
            return `${baseClass} border-green-500 focus:ring-green-500`;
        }
        return `${baseClass} border-gray-300 focus:ring-blue-500`;
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // Validate file type
        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
        if (!allowedTypes.includes(file.type)) {
            toast.error("Invalid file type. Please upload JPG, PNG, WebP or GIF");
            return;
        }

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

        // Validate the field
        const error = validateSubServiceField(field, value, index);
        setSubServiceErrors(prev => ({
            ...prev,
            [`${index}_${field}`]: error
        }));
    };

    const getSubServiceInputClass = (index, field) => {
        const error = subServiceErrors[`${index}_${field}`];
        const baseClass = "w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 transition";
        if (error) return `${baseClass} border-red-500 focus:ring-red-500`;
        return `${baseClass} border-gray-300 focus:ring-blue-500`;
    };

    const removeSubService = (index) => {
        setSubServices(subServices.filter((_, i) => i !== index));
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
        setErrors({});
        setTouched({});
        setPermanentErrors({});
        setPermanentTouched({});
        setSubServiceErrors({});
    };

    const validateForm = () => {
        const newErrors = {};
        const fieldsToValidate = ['title', 'category', 'basePrice', 'description', 'tags'];

        fieldsToValidate.forEach(field => {
            const error = validateField(field, serviceForm[field]);
            if (error) newErrors[field] = error;
        });

        // Validate permanent service fields
        const newPermanentErrors = {};
        if (serviceForm.serviceType === 'permanent') {
            const salaryError = validatePermanentField('salaryPerMonth', permanentDetails.salaryPerMonth);
            if (salaryError) newPermanentErrors.salaryPerMonth = salaryError;

            const hoursError = validatePermanentField('workingHoursPerDay', permanentDetails.workingHoursPerDay);
            if (hoursError) newPermanentErrors.workingHoursPerDay = hoursError;
        }
        setPermanentErrors(newPermanentErrors);
        setPermanentTouched({ salaryPerMonth: true, workingHoursPerDay: true, experienceRequired: true, benefits: true });

        // Validate sub-services
        const newSubErrors = {};
        subServices.forEach((sub, index) => {
            const nameError = validateSubServiceField('name', sub.name, index);
            if (nameError) newSubErrors[`${index}_name`] = nameError;

            const priceError = validateSubServiceField('price', sub.price, index);
            if (priceError) newSubErrors[`${index}_price`] = priceError;

            const discountError = validateSubServiceField('discountPrice', sub.discountPrice, index);
            if (discountError) newSubErrors[`${index}_discountPrice`] = discountError;
        });
        setSubServiceErrors(newSubErrors);

        setErrors(newErrors);
        setTouched(prev => {
            const allTouched = { ...prev };
            fieldsToValidate.forEach(f => allTouched[f] = true);
            return allTouched;
        });

        const hasErrors = Object.keys(newErrors).length > 0 ||
            Object.keys(newPermanentErrors).length > 0 ||
            Object.keys(newSubErrors).length > 0;
        return !hasErrors;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            toast.error("Please fix the errors in the form");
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
                image: base64Image || undefined,
                subServices: subServices.map(sub => ({
                    ...sub,
                    price: Number(sub.price) || 0,
                    discountPrice: Number(sub.discountPrice) || undefined,
                    includes: sub.includes.split(",").map(i => i.trim()).filter(Boolean)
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

            const res = await fetch(`${API_BASE}api/services`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(payload),
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.message || "Failed to add service");
            }

            toast.success("Service added successfully!");
            resetForm();
            navigate("/admin/services");
        } catch (err) {
            toast.error(err.message || "Failed to add service");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <h1 className="text-2xl font-bold mb-6">Add New Service</h1>
            <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow p-6 space-y-6">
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
                                onChange={(e) => handleChange('title', e.target.value)}
                                onBlur={() => handleBlur('title')}
                                className={getInputClass('title')}
                                placeholder="Enter service title"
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
                                onChange={(e) => handleChange('category', e.target.value)}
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
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Service Type <span className="text-red-500">*</span>
                            </label>
                            <select
                                value={serviceForm.serviceType}
                                onChange={(e) => handleChange('serviceType', e.target.value)}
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
                                onChange={(e) => handleChange('basePrice', e.target.value)}
                                onBlur={() => handleBlur('basePrice')}
                                className={getInputClass('basePrice')}
                                placeholder="0"
                                min="0"
                            />
                            {errors.basePrice && touched.basePrice && (
                                <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                    <AlertCircle size={12} /> {errors.basePrice}
                                </p>
                            )}
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                            <textarea
                                value={serviceForm.description}
                                onChange={(e) => handleChange('description', e.target.value)}
                                onBlur={() => handleBlur('description')}
                                className={getInputClass('description')}
                                rows={3}
                                placeholder="Describe the service..."
                                maxLength={1000}
                            />
                            {errors.description && touched.description && (
                                <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                    <AlertCircle size={12} /> {errors.description}
                                </p>
                            )}
                            <p className="text-xs text-gray-400 mt-1">{serviceForm.description.length}/1000</p>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Tags (comma separated)</label>
                            <input
                                type="text"
                                value={serviceForm.tags}
                                onChange={(e) => handleChange('tags', e.target.value)}
                                onBlur={() => handleBlur('tags')}
                                className={getInputClass('tags')}
                                placeholder="repair, maintenance, plumbing"
                            />
                            {errors.tags && touched.tags && (
                                <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                    <AlertCircle size={12} /> {errors.tags}
                                </p>
                            )}
                            <p className="text-xs text-gray-400 mt-1">Max 15 tags</p>
                        </div>
                        <div className="flex items-center">
                            <label className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={serviceForm.isFeatured}
                                    onChange={(e) => handleChange('isFeatured', e.target.checked)}
                                    className="w-4 h-4 text-blue-600"
                                />
                                <span className="text-sm text-gray-700">Featured Service</span>
                            </label>
                        </div>
                    </div>
                </div>

                {/* Image Upload */}
                <div className="bg-gray-50 rounded-lg p-4">
                    <h3 className="text-lg font-semibold mb-4">Service Image</h3>
                    <div className="flex items-center gap-6">
                        {imagePreview ? (
                            <div className="relative">
                                <img src={imagePreview} alt="Preview" className="w-32 h-32 object-cover rounded-lg" />
                                <button
                                    type="button"
                                    onClick={() => { setImagePreview(null); setBase64Image(null); }}
                                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            </div>
                        ) : (
                            <div className="w-32 h-32 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center">
                                <span className="text-gray-400 text-sm">No image</span>
                            </div>
                        )}
                        <div>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleImageChange}
                                className="hidden"
                                id="imageUpload"
                            />
                            <label
                                htmlFor="imageUpload"
                                className="cursor-pointer bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                            >
                                Upload Image
                            </label>
                            <p className="text-xs text-gray-500 mt-2">Max 5MB, JPG/PNG</p>
                        </div>
                    </div>
                </div>

                {/* Permanent Service Details */}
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
                                    onBlur={() => handlePermanentBlur('salaryPerMonth')}
                                    className={getPermanentInputClass('salaryPerMonth')}
                                    placeholder="e.g., 15000"
                                    min="1000"
                                />
                                {permanentErrors.salaryPerMonth && permanentTouched.salaryPerMonth && (
                                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                        <AlertCircle size={12} /> {permanentErrors.salaryPerMonth}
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
                                    onBlur={() => handlePermanentBlur('workingHoursPerDay')}
                                    className={getPermanentInputClass('workingHoursPerDay')}
                                    placeholder="e.g., 8"
                                    min="1"
                                    max="12"
                                />
                                {permanentErrors.workingHoursPerDay && permanentTouched.workingHoursPerDay && (
                                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                        <AlertCircle size={12} /> {permanentErrors.workingHoursPerDay}
                                    </p>
                                )}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Experience Required</label>
                                <input
                                    type="text"
                                    value={permanentDetails.experienceRequired}
                                    onChange={(e) => handlePermanentChange('experienceRequired', e.target.value)}
                                    onBlur={() => handlePermanentBlur('experienceRequired')}
                                    className={getPermanentInputClass('experienceRequired')}
                                    placeholder="e.g., 2+ years"
                                    maxLength={100}
                                />
                                <p className="text-xs text-gray-400 mt-1">{permanentDetails.experienceRequired.length}/100</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Benefits (comma separated)</label>
                                <input
                                    type="text"
                                    value={permanentDetails.benefits}
                                    onChange={(e) => handlePermanentChange('benefits', e.target.value)}
                                    onBlur={() => handlePermanentBlur('benefits')}
                                    className={getPermanentInputClass('benefits')}
                                    placeholder="Food, Transport, Insurance"
                                    maxLength={200}
                                />
                                <p className="text-xs text-gray-400 mt-1">{permanentDetails.benefits.length}/200</p>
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
                            className="flex items-center gap-1 text-blue-600 hover:text-blue-700 text-sm font-medium"
                        >
                            <Plus className="w-4 h-4" />
                            Add Option
                        </button>
                    </div>
                    {subServices.length === 0 ? (
                        <p className="text-gray-500 text-sm text-center py-4">No service options added. Click "Add Option" to create variants.</p>
                    ) : (
                        <div className="space-y-4">
                            {subServices.map((sub, index) => (
                                <div key={index} className="border rounded-lg p-4 bg-white">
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
                                            <label className="block text-xs text-gray-600 mb-1">
                                                Name <span className="text-red-500">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                value={sub.name}
                                                onChange={(e) => updateSubService(index, "name", e.target.value)}
                                                className={getSubServiceInputClass(index, 'name')}
                                                placeholder="e.g., Basic Package"
                                                maxLength={100}
                                            />
                                            {subServiceErrors[`${index}_name`] && (
                                                <p className="text-red-500 text-xs mt-1">{subServiceErrors[`${index}_name`]}</p>
                                            )}
                                        </div>
                                        <div>
                                            <label className="block text-xs text-gray-600 mb-1">
                                                Price (₹) <span className="text-red-500">*</span>
                                            </label>
                                            <input
                                                type="number"
                                                value={sub.price}
                                                onChange={(e) => updateSubService(index, "price", e.target.value)}
                                                className={getSubServiceInputClass(index, 'price')}
                                                min="0"
                                            />
                                            {subServiceErrors[`${index}_price`] && (
                                                <p className="text-red-500 text-xs mt-1">{subServiceErrors[`${index}_price`]}</p>
                                            )}
                                        </div>
                                        <div>
                                            <label className="block text-xs text-gray-600 mb-1">Discount Price (₹)</label>
                                            <input
                                                type="number"
                                                value={sub.discountPrice}
                                                onChange={(e) => updateSubService(index, "discountPrice", e.target.value)}
                                                className={getSubServiceInputClass(index, 'discountPrice')}
                                                min="0"
                                            />
                                            {subServiceErrors[`${index}_discountPrice`] && (
                                                <p className="text-red-500 text-xs mt-1">{subServiceErrors[`${index}_discountPrice`]}</p>
                                            )}
                                        </div>
                                        <div>
                                            <label className="block text-xs text-gray-600 mb-1">Duration</label>
                                            <input
                                                type="text"
                                                value={sub.duration}
                                                onChange={(e) => updateSubService(index, "duration", e.target.value)}
                                                className={getSubServiceInputClass(index, 'duration')}
                                                placeholder="e.g., 30 mins"
                                                maxLength={50}
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs text-gray-600 mb-1">Warranty</label>
                                            <input
                                                type="text"
                                                value={sub.warranty}
                                                onChange={(e) => updateSubService(index, "warranty", e.target.value)}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                                                placeholder="e.g., 30 days"
                                                maxLength={50}
                                            />
                                        </div>
                                        <div className="flex items-end pb-2">
                                            <label className="flex items-center gap-2">
                                                <input
                                                    type="checkbox"
                                                    checked={sub.isPopular}
                                                    onChange={(e) => updateSubService(index, "isPopular", e.target.checked)}
                                                    className="w-4 h-4"
                                                />
                                                <span className="text-sm">Popular</span>
                                            </label>
                                        </div>
                                        <div className="md:col-span-2">
                                            <label className="block text-xs text-gray-600 mb-1">Description</label>
                                            <input
                                                type="text"
                                                value={sub.description}
                                                onChange={(e) => updateSubService(index, "description", e.target.value)}
                                                className={getSubServiceInputClass(index, 'description')}
                                                maxLength={200}
                                                placeholder="Brief description (max 200 chars)"
                                            />
                                            {subServiceErrors[`${index}_description`] && (
                                                <p className="text-red-500 text-xs mt-1">{subServiceErrors[`${index}_description`]}</p>
                                            )}
                                        </div>
                                        <div>
                                            <label className="block text-xs text-gray-600 mb-1">Includes (comma separated)</label>
                                            <input
                                                type="text"
                                                value={sub.includes}
                                                onChange={(e) => updateSubService(index, "includes", e.target.value)}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                                                placeholder="item1, item2"
                                                maxLength={200}
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Submit */}
                <div className="flex gap-4">
                    <button
                        type="submit"
                        disabled={loading}
                        className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
                    >
                        {loading ? "Adding Service..." : "Add Service"}
                    </button>
                    <button
                        type="button"
                        onClick={resetForm}
                        className="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                    >
                        Reset
                    </button>
                </div>
            </form>
        </div>
    );
}
