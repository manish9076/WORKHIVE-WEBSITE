// src/pages/agent/NewRequirement.jsx
import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
    ArrowLeft,
    Building2,
    User,
    Phone,
    Mail,
    Briefcase,
    Users,
    MapPin,
    IndianRupee,
    Clock,
    Calendar,
    FileText,
    Send,
    Save,
    AlertCircle,
    CheckCircle
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { validators, formatPhoneNumber } from "../../utils/validation";

const API_BASE = import.meta.env.VITE_SERVER_ROUTE || "http://localhost:8800/";

export default function NewRequirement() {
    const { user, token } = useAuth();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [categories, setCategories] = useState([]);
    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});

    const [formData, setFormData] = useState({
        // Company Details
        companyName: "",
        contactPerson: "",
        contactPhone: "",
        contactEmail: "",

        // Requirement Details
        serviceCategory: "",
        serviceType: "",
        numberOfWorkers: 1,
        experienceRequired: "",
        gender: "any",
        ageMin: "",
        ageMax: "",

        // Work Details
        workType: "full-time",
        workingHoursPerDay: 8,
        workingDays: "Monday to Saturday",
        shiftTiming: "",

        // Compensation
        salaryOffered: "",
        salaryType: "monthly",
        additionalBenefits: "",

        // Location
        address: "",
        city: "",
        state: "",
        pincode: "",

        // Additional Info
        description: "",
        specialRequirements: "",
        startDate: "",
        duration: "",
        urgency: "medium"
    });

    useEffect(() => {
        if (!user || user.role !== "agent") {
            navigate("/agent/login");
            return;
        }
        fetchCategories();
    }, [user]);

    const fetchCategories = async () => {
        try {
            const res = await fetch(`${API_BASE}api/categories`);
            const data = await res.json();
            setCategories(data.filter(c => c.serviceType === "permanent"));
        } catch (err) {
            console.error("Failed to fetch categories");
        }
    };

    const validateField = (field, value) => {
        switch (field) {
            case "companyName":
                if (!value?.trim()) return "Company name is required";
                if (value.length < 2) return "Must be at least 2 characters";
                if (value.length > 100) return "Cannot exceed 100 characters";
                return null;
            case "contactPerson":
                if (!value?.trim()) return "Contact person is required";
                if (value.length < 2) return "Must be at least 2 characters";
                return null;
            case "contactPhone":
                if (!value?.trim()) return "Phone number is required";
                if (!/^[6-9]\d{9}$/.test(value.replace(/\D/g, ""))) return "Enter valid 10-digit phone";
                return null;
            case "contactEmail":
                if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter valid email";
                return null;
            case "serviceType":
                if (!value?.trim()) return "Service type is required";
                return null;
            case "numberOfWorkers":
                if (!value || value < 1) return "At least 1 worker required";
                if (value > 1000) return "Cannot exceed 1000";
                return null;
            case "salaryOffered":
                if (!value) return "Salary is required";
                if (value < 1000) return "Minimum salary is ₹1,000";
                return null;
            case "address":
                if (!value?.trim()) return "Address is required";
                if (value.length < 1) return "Address too short";
                return null;
            case "city":
                if (!value?.trim()) return "City is required";
                return null;
            case "workingHoursPerDay":
                if (value < 1 || value > 12) return "Hours must be 1-12";
                return null;
            default:
                return null;
        }
    };

    const handleChange = (field, value) => {
        let processedValue = value;

        if (field === "contactPhone") {
            processedValue = formatPhoneNumber(value);
        }

        setFormData(prev => ({ ...prev, [field]: processedValue }));

        if (touched[field]) {
            setErrors(prev => ({ ...prev, [field]: validateField(field, processedValue) }));
        }
    };

    const handleBlur = (field) => {
        setTouched(prev => ({ ...prev, [field]: true }));
        setErrors(prev => ({ ...prev, [field]: validateField(field, formData[field]) }));
    };

    const getInputClass = (field) => {
        const base = "w-full px-4 py-2 border rounded-lg focus:ring-2 transition";
        if (errors[field] && touched[field]) return `${base} border-red-500 focus:ring-red-500`;
        if (touched[field] && !errors[field] && formData[field]) return `${base} border-green-500 focus:ring-green-500`;
        return `${base} border-gray-300 focus:ring-blue-500`;
    };

    const validateForm = () => {
        const requiredFields = [
            "companyName", "contactPerson", "contactPhone", "serviceType",
            "numberOfWorkers", "salaryOffered", "address", "city"
        ];

        const newErrors = {};
        requiredFields.forEach(field => {
            const error = validateField(field, formData[field]);
            if (error) newErrors[field] = error;
        });

        // Email validation if provided
        if (formData.contactEmail) {
            const emailError = validateField("contactEmail", formData.contactEmail);
            if (emailError) newErrors.contactEmail = emailError;
        }

        setErrors(newErrors);
        setTouched(Object.fromEntries(requiredFields.map(f => [f, true])));

        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (isDraft = false) => {
        if (!isDraft && !validateForm()) {
            toast.error("Please fix the errors in the form");
            return;
        }

        setLoading(true);
        try {
            const payload = {
                companyName: formData.companyName,
                contactPerson: formData.contactPerson,
                contactPhone: formData.contactPhone.replace(/\D/g, ""),
                contactEmail: formData.contactEmail || undefined,
                serviceCategory: formData.serviceCategory || undefined,
                serviceType: formData.serviceType,
                numberOfWorkers: parseInt(formData.numberOfWorkers),
                experienceRequired: formData.experienceRequired || undefined,
                gender: formData.gender,
                ageRange: (formData.ageMin || formData.ageMax) ? {
                    min: formData.ageMin ? parseInt(formData.ageMin) : undefined,
                    max: formData.ageMax ? parseInt(formData.ageMax) : undefined
                } : undefined,
                workType: formData.workType,
                workingHoursPerDay: parseInt(formData.workingHoursPerDay),
                workingDays: formData.workingDays || undefined,
                shiftTiming: formData.shiftTiming || undefined,
                salaryOffered: parseInt(formData.salaryOffered),
                salaryType: formData.salaryType,
                additionalBenefits: formData.additionalBenefits || undefined,
                workLocation: {
                    address: formData.address,
                    city: formData.city,
                    state: formData.state || undefined,
                    pincode: formData.pincode || undefined
                },
                description: formData.description || undefined,
                specialRequirements: formData.specialRequirements || undefined,
                startDate: formData.startDate || undefined,
                duration: formData.duration || undefined,
                urgency: formData.urgency,
                status: isDraft ? "draft" : "pending"
            };

            const res = await fetch(`${API_BASE}api/requirements`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(payload)
            });

            const data = await res.json();

            if (!res.ok) throw new Error(data.message);

            toast.success(isDraft ? "Saved as draft" : "Requirement submitted successfully!");
            navigate("/agent/dashboard");
        } catch (err) {
            toast.error(err.message || "Failed to submit requirement");
        } finally {
            setLoading(false);
        }
    };

    const serviceTypes = [
        "Driver", "Maid", "Cook", "Babysitter", "Security Guard", "Gardener",
        "Cleaner", "Caretaker", "Nurse", "Electrician", "Plumber", "Carpenter",
        "Painter", "Office Boy", "Receptionist", "Delivery Boy", "Watchman", "Other"
    ];

    return (
        <div className="min-h-screen bg-gray-50 pt-20 pb-12">
            {/* Header */}
            <div className="bg-white shadow-sm sticky top-0 z-10">
                <div className="max-w-4xl mx-auto px-4 py-4">
                    <div className="flex items-center gap-4">
                        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-lg">
                            <ArrowLeft className="w-5 h-5" />
                        </button>
                        <div>
                            <h1 className="text-xl font-bold text-gray-800">New Requirement</h1>
                            <p className="text-sm text-gray-500">Submit a worker requirement request</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-4xl mx-auto px-4 py-6">
                <form onSubmit={(e) => { e.preventDefault(); handleSubmit(false); }}>
                    {/* Company Details */}
                    <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <Building2 className="w-5 h-5 text-blue-600" />
                            Company / Client Details
                        </h2>
                        <div className="grid md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Company Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={formData.companyName}
                                    onChange={(e) => handleChange("companyName", e.target.value)}
                                    onBlur={() => handleBlur("companyName")}
                                    className={getInputClass("companyName")}
                                    placeholder="Enter company/client name"
                                    maxLength={100}
                                />
                                {errors.companyName && touched.companyName && (
                                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                        <AlertCircle size={12} /> {errors.companyName}
                                    </p>
                                )}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Contact Person <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={formData.contactPerson}
                                    onChange={(e) => handleChange("contactPerson", e.target.value)}
                                    onBlur={() => handleBlur("contactPerson")}
                                    className={getInputClass("contactPerson")}
                                    placeholder="Name of contact person"
                                    maxLength={50}
                                />
                                {errors.contactPerson && touched.contactPerson && (
                                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                        <AlertCircle size={12} /> {errors.contactPerson}
                                    </p>
                                )}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Phone Number <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">+91</span>
                                    <input
                                        type="tel"
                                        value={formData.contactPhone}
                                        onChange={(e) => handleChange("contactPhone", e.target.value)}
                                        onBlur={() => handleBlur("contactPhone")}
                                        className={`${getInputClass("contactPhone")} pl-12`}
                                        placeholder="9876543210"
                                        maxLength={10}
                                    />
                                </div>
                                {errors.contactPhone && touched.contactPhone && (
                                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                        <AlertCircle size={12} /> {errors.contactPhone}
                                    </p>
                                )}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Email (Optional)
                                </label>
                                <input
                                    type="email"
                                    value={formData.contactEmail}
                                    onChange={(e) => handleChange("contactEmail", e.target.value)}
                                    onBlur={() => handleBlur("contactEmail")}
                                    className={getInputClass("contactEmail")}
                                    placeholder="email@company.com"
                                />
                                {errors.contactEmail && touched.contactEmail && (
                                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                        <AlertCircle size={12} /> {errors.contactEmail}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Requirement Details */}
                    <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <Briefcase className="w-5 h-5 text-blue-600" />
                            Requirement Details
                        </h2>
                        <div className="grid md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Service Type <span className="text-red-500">*</span>
                                </label>
                                <select
                                    value={formData.serviceType}
                                    onChange={(e) => handleChange("serviceType", e.target.value)}
                                    onBlur={() => handleBlur("serviceType")}
                                    className={getInputClass("serviceType")}
                                >
                                    <option value="">Select worker type</option>
                                    {serviceTypes.map(type => (
                                        <option key={type} value={type}>{type}</option>
                                    ))}
                                </select>
                                {errors.serviceType && touched.serviceType && (
                                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                        <AlertCircle size={12} /> {errors.serviceType}
                                    </p>
                                )}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Number of Workers <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="number"
                                    value={formData.numberOfWorkers}
                                    onChange={(e) => handleChange("numberOfWorkers", e.target.value)}
                                    onBlur={() => handleBlur("numberOfWorkers")}
                                    className={getInputClass("numberOfWorkers")}
                                    min="1"
                                    max="1000"
                                />
                                {errors.numberOfWorkers && touched.numberOfWorkers && (
                                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                        <AlertCircle size={12} /> {errors.numberOfWorkers}
                                    </p>
                                )}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Experience Required
                                </label>
                                <input
                                    type="text"
                                    value={formData.experienceRequired}
                                    onChange={(e) => handleChange("experienceRequired", e.target.value)}
                                    className={getInputClass("experienceRequired")}
                                    placeholder="e.g., 2+ years, Fresher"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Gender Preference
                                </label>
                                <select
                                    value={formData.gender}
                                    onChange={(e) => handleChange("gender", e.target.value)}
                                    className={getInputClass("gender")}
                                >
                                    <option value="any">Any</option>
                                    <option value="male">Male</option>
                                    <option value="female">Female</option>
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Min Age
                                    </label>
                                    <input
                                        type="number"
                                        value={formData.ageMin}
                                        onChange={(e) => handleChange("ageMin", e.target.value)}
                                        className={getInputClass("ageMin")}
                                        placeholder="18"
                                        min="18"
                                        max="65"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Max Age
                                    </label>
                                    <input
                                        type="number"
                                        value={formData.ageMax}
                                        onChange={(e) => handleChange("ageMax", e.target.value)}
                                        className={getInputClass("ageMax")}
                                        placeholder="55"
                                        min="18"
                                        max="65"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Urgency Level
                                </label>
                                <select
                                    value={formData.urgency}
                                    onChange={(e) => handleChange("urgency", e.target.value)}
                                    className={getInputClass("urgency")}
                                >
                                    <option value="low">Low - Can wait</option>
                                    <option value="medium">Medium - Within a week</option>
                                    <option value="high">High - Within 2-3 days</option>
                                    <option value="urgent">Urgent - ASAP</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Work Details */}
                    <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <Clock className="w-5 h-5 text-blue-600" />
                            Work Details
                        </h2>
                        <div className="grid md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Work Type
                                </label>
                                <select
                                    value={formData.workType}
                                    onChange={(e) => handleChange("workType", e.target.value)}
                                    className={getInputClass("workType")}
                                >
                                    <option value="full-time">Full Time</option>
                                    <option value="part-time">Part Time</option>
                                    <option value="contract">Contract</option>
                                    <option value="temporary">Temporary</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Working Hours/Day
                                </label>
                                <input
                                    type="number"
                                    value={formData.workingHoursPerDay}
                                    onChange={(e) => handleChange("workingHoursPerDay", e.target.value)}
                                    onBlur={() => handleBlur("workingHoursPerDay")}
                                    className={getInputClass("workingHoursPerDay")}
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
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Working Days
                                </label>
                                <input
                                    type="text"
                                    value={formData.workingDays}
                                    onChange={(e) => handleChange("workingDays", e.target.value)}
                                    className={getInputClass("workingDays")}
                                    placeholder="e.g., Monday to Saturday"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Shift Timing
                                </label>
                                <input
                                    type="text"
                                    value={formData.shiftTiming}
                                    onChange={(e) => handleChange("shiftTiming", e.target.value)}
                                    className={getInputClass("shiftTiming")}
                                    placeholder="e.g., 9 AM - 6 PM"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Compensation */}
                    <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <IndianRupee className="w-5 h-5 text-blue-600" />
                            Compensation
                        </h2>
                        <div className="grid md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Salary Offered (₹) <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="number"
                                    value={formData.salaryOffered}
                                    onChange={(e) => handleChange("salaryOffered", e.target.value)}
                                    onBlur={() => handleBlur("salaryOffered")}
                                    className={getInputClass("salaryOffered")}
                                    placeholder="15000"
                                    min="1000"
                                />
                                {errors.salaryOffered && touched.salaryOffered && (
                                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                        <AlertCircle size={12} /> {errors.salaryOffered}
                                    </p>
                                )}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Salary Type
                                </label>
                                <select
                                    value={formData.salaryType}
                                    onChange={(e) => handleChange("salaryType", e.target.value)}
                                    className={getInputClass("salaryType")}
                                >
                                    <option value="monthly">Per Month</option>
                                    <option value="daily">Per Day</option>
                                    <option value="hourly">Per Hour</option>
                                    <option value="weekly">Per Week</option>
                                </select>
                            </div>
                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Additional Benefits
                                </label>
                                <input
                                    type="text"
                                    value={formData.additionalBenefits}
                                    onChange={(e) => handleChange("additionalBenefits", e.target.value)}
                                    className={getInputClass("additionalBenefits")}
                                    placeholder="e.g., Food, Transport, Accommodation, Insurance"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Location */}
                    <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <MapPin className="w-5 h-5 text-blue-600" />
                            Work Location
                        </h2>
                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Address <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    value={formData.address}
                                    onChange={(e) => handleChange("address", e.target.value)}
                                    onBlur={() => handleBlur("address")}
                                    className={getInputClass("address")}
                                    placeholder="Full address where work will be performed"
                                    rows={2}
                                    maxLength={200}
                                />
                                {errors.address && touched.address && (
                                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                        <AlertCircle size={12} /> {errors.address}
                                    </p>
                                )}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    City <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={formData.city}
                                    onChange={(e) => handleChange("city", e.target.value)}
                                    onBlur={() => handleBlur("city")}
                                    className={getInputClass("city")}
                                    placeholder="City name"
                                />
                                {errors.city && touched.city && (
                                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                        <AlertCircle size={12} /> {errors.city}
                                    </p>
                                )}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    State
                                </label>
                                <input
                                    type="text"
                                    value={formData.state}
                                    onChange={(e) => handleChange("state", e.target.value)}
                                    className={getInputClass("state")}
                                    placeholder="State"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Pincode
                                </label>
                                <input
                                    type="text"
                                    value={formData.pincode}
                                    onChange={(e) => handleChange("pincode", e.target.value)}
                                    className={getInputClass("pincode")}
                                    placeholder="6-digit pincode"
                                    maxLength={6}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Additional Info */}
                    <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
                        <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <FileText className="w-5 h-5 text-blue-600" />
                            Additional Information
                        </h2>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Job Description
                                </label>
                                <textarea
                                    value={formData.description}
                                    onChange={(e) => handleChange("description", e.target.value)}
                                    className={getInputClass("description")}
                                    placeholder="Describe the job responsibilities and duties..."
                                    rows={3}
                                    maxLength={500}
                                />
                                <p className="text-xs text-gray-400 mt-1">{formData.description.length}/500</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Special Requirements
                                </label>
                                <textarea
                                    value={formData.specialRequirements}
                                    onChange={(e) => handleChange("specialRequirements", e.target.value)}
                                    className={getInputClass("specialRequirements")}
                                    placeholder="Any specific skills, certifications, or requirements..."
                                    rows={2}
                                    maxLength={300}
                                />
                                <p className="text-xs text-gray-400 mt-1">{formData.specialRequirements.length}/300</p>
                            </div>
                            <div className="grid md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Expected Start Date
                                    </label>
                                    <input
                                        type="date"
                                        value={formData.startDate}
                                        onChange={(e) => handleChange("startDate", e.target.value)}
                                        className={getInputClass("startDate")}
                                        min={new Date().toISOString().split("T")[0]}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Duration
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.duration}
                                        onChange={(e) => handleChange("duration", e.target.value)}
                                        className={getInputClass("duration")}
                                        placeholder="e.g., 6 months, 1 year, Permanent"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Submit Buttons */}
                    <div className="flex flex-col sm:flex-row gap-3">
                        <button
                            type="button"
                            onClick={() => handleSubmit(true)}
                            disabled={loading}
                            className="flex-1 flex items-center justify-center gap-2 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 transition"
                        >
                            <Save className="w-5 h-5" />
                            Save as Draft
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
                        >
                            {loading ? (
                                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            ) : (
                                <Send className="w-5 h-5" />
                            )}
                            Submit for Review
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
