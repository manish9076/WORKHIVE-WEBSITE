// src/pages/agent/EditRequirement.jsx
import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
    ArrowLeft,
    Save,
    Send,
    Building2,
    Users,
    MapPin,
    IndianRupee,
    Clock,
    Briefcase,
    FileText,
    AlertCircle
} from "lucide-react";
import toast from "react-hot-toast";

const API_BASE = import.meta.env.VITE_SERVER_ROUTE || "http://localhost:8800/";

const SERVICE_TYPES = [
    "Driver",
    "Maid",
    "Cook",
    "Baby Sitter",
    "Security Guard",
    "Office Boy",
    "Peon",
    "Electrician",
    "Plumber",
    "Carpenter",
    "Gardener",
    "Cleaner",
    "Helper",
    "Other"
];

export default function EditRequirement() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { token } = useAuth();

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [canEdit, setCanEdit] = useState(false);

    const [formData, setFormData] = useState({
        companyName: "",
        contactPerson: "",
        contactPhone: "",
        contactEmail: "",
        serviceType: "",
        numberOfWorkers: 1,
        experienceRequired: "",
        gender: "any",
        ageMin: "",
        ageMax: "",
        workType: "full-time",
        workingHoursPerDay: 8,
        workingDays: "Monday to Saturday",
        shiftTiming: "",
        salaryOffered: "",
        salaryType: "month",
        additionalBenefits: "",
        address: "",
        city: "",
        state: "",
        pincode: "",
        description: "",
        specialRequirements: "",
        expectedStartDate: "",
        duration: "",
        urgency: "medium"
    });

    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});

    useEffect(() => {
        fetchRequirement();
    }, [id]);

    const fetchRequirement = async () => {
        try {
            const res = await fetch(`${API_BASE}api/requirements/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();

            if (res.ok) {
                const req = data.requirement;

                // Check if can be edited
                if (!["draft", "rejected"].includes(req.status)) {
                    toast.error("This requirement cannot be edited");
                    navigate(`/agent/requirement/${id}`);
                    return;
                }

                setCanEdit(true);

                // Populate form data
                setFormData({
                    companyName: req.companyName || "",
                    contactPerson: req.contactPerson || "",
                    contactPhone: req.contactPhone || "",
                    contactEmail: req.contactEmail || "",
                    serviceType: req.serviceType || "",
                    numberOfWorkers: req.numberOfWorkers || 1,
                    experienceRequired: req.experienceRequired || "",
                    gender: req.gender || "any",
                    ageMin: req.ageRange?.min || "",
                    ageMax: req.ageRange?.max || "",
                    workType: req.workType || "full-time",
                    workingHoursPerDay: req.workingHoursPerDay || 8,
                    workingDays: req.workingDays || "Monday to Saturday",
                    shiftTiming: req.shiftTiming || "",
                    salaryOffered: req.salaryOffered || "",
                    salaryType: req.salaryType || "month",
                    additionalBenefits: req.additionalBenefits || "",
                    address: req.workLocation?.address || "",
                    city: req.workLocation?.city || "",
                    state: req.workLocation?.state || "",
                    pincode: req.workLocation?.pincode || "",
                    description: req.description || "",
                    specialRequirements: req.specialRequirements || "",
                    expectedStartDate: req.expectedStartDate ? req.expectedStartDate.split("T")[0] : "",
                    duration: req.duration || "",
                    urgency: req.urgency || "medium"
                });
            } else {
                toast.error(data.message || "Failed to load requirement");
                navigate("/agent/dashboard");
            }
        } catch (err) {
            toast.error("Failed to load requirement");
            navigate("/agent/dashboard");
        } finally {
            setLoading(false);
        }
    };

    const validateField = (name, value) => {
        switch (name) {
            case "companyName":
                if (!value.trim()) return "Company name is required";
                if (value.trim().length < 2) return "Company name must be at least 2 characters";
                return null;
            case "contactPerson":
                if (!value.trim()) return "Contact person name is required";
                return null;
            case "contactPhone":
                if (!value) return "Contact phone is required";
                if (!/^[6-9]\d{9}$/.test(value)) return "Enter a valid 10-digit phone number";
                return null;
            case "contactEmail":
                if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter a valid email";
                return null;
            case "serviceType":
                if (!value) return "Service type is required";
                return null;
            case "numberOfWorkers":
                if (!value || value < 1) return "At least 1 worker is required";
                return null;
            case "salaryOffered":
                if (!value) return "Salary is required";
                if (value < 1000) return "Salary must be at least ₹1,000";
                return null;
            case "address":
                if (!value.trim()) return "Address is required";
                return null;
            case "city":
                if (!value.trim()) return "City is required";
                return null;
            case "state":
                if (!value.trim()) return "State is required";
                return null;
            case "pincode":
                if (value && !/^\d{6}$/.test(value)) return "Enter a valid 6-digit pincode";
                return null;
            default:
                return null;
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));

        if (touched[name]) {
            setErrors(prev => ({ ...prev, [name]: validateField(name, value) }));
        }
    };

    const handleBlur = (e) => {
        const { name, value } = e.target;
        setTouched(prev => ({ ...prev, [name]: true }));
        setErrors(prev => ({ ...prev, [name]: validateField(name, value) }));
    };

    const validateForm = () => {
        const requiredFields = [
            "companyName", "contactPerson", "contactPhone", "serviceType",
            "numberOfWorkers", "salaryOffered", "address", "city", "state"
        ];

        const newErrors = {};
        let hasErrors = false;

        requiredFields.forEach(field => {
            const error = validateField(field, formData[field]);
            if (error) {
                newErrors[field] = error;
                hasErrors = true;
            }
        });

        // Validate optional fields that have values
        if (formData.contactEmail) {
            const emailError = validateField("contactEmail", formData.contactEmail);
            if (emailError) {
                newErrors.contactEmail = emailError;
                hasErrors = true;
            }
        }
        if (formData.pincode) {
            const pincodeError = validateField("pincode", formData.pincode);
            if (pincodeError) {
                newErrors.pincode = pincodeError;
                hasErrors = true;
            }
        }

        setErrors(newErrors);
        setTouched(requiredFields.reduce((acc, field) => ({ ...acc, [field]: true }), {}));

        return !hasErrors;
    };

    const preparePayload = () => {
        return {
            companyName: formData.companyName.trim(),
            contactPerson: formData.contactPerson.trim(),
            contactPhone: formData.contactPhone,
            contactEmail: formData.contactEmail.trim() || undefined,
            serviceType: formData.serviceType,
            numberOfWorkers: parseInt(formData.numberOfWorkers),
            experienceRequired: formData.experienceRequired.trim() || undefined,
            gender: formData.gender,
            ageRange: formData.ageMin && formData.ageMax ? {
                min: parseInt(formData.ageMin),
                max: parseInt(formData.ageMax)
            } : undefined,
            workType: formData.workType,
            workingHoursPerDay: parseInt(formData.workingHoursPerDay),
            workingDays: formData.workingDays,
            shiftTiming: formData.shiftTiming.trim() || undefined,
            salaryOffered: parseInt(formData.salaryOffered),
            salaryType: formData.salaryType,
            additionalBenefits: formData.additionalBenefits.trim() || undefined,
            workLocation: {
                address: formData.address.trim(),
                city: formData.city.trim(),
                state: formData.state.trim(),
                pincode: formData.pincode || undefined
            },
            description: formData.description.trim() || undefined,
            specialRequirements: formData.specialRequirements.trim() || undefined,
            expectedStartDate: formData.expectedStartDate || undefined,
            duration: formData.duration.trim() || undefined,
            urgency: formData.urgency
        };
    };

    const handleSave = async () => {
        if (!validateForm()) {
            toast.error("Please fix the errors before saving");
            return;
        }

        setSubmitting(true);
        try {
            const res = await fetch(`${API_BASE}api/requirements/${id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(preparePayload())
            });

            const data = await res.json();
            if (res.ok) {
                toast.success("Requirement saved successfully");
                navigate(`/agent/requirement/${id}`);
            } else {
                throw new Error(data.message);
            }
        } catch (err) {
            toast.error(err.message || "Failed to save requirement");
        } finally {
            setSubmitting(false);
        }
    };

    const handleSaveAndSubmit = async () => {
        if (!validateForm()) {
            toast.error("Please fix the errors before submitting");
            return;
        }

        if (!window.confirm("Are you sure you want to submit this requirement for review?")) {
            return;
        }

        setSubmitting(true);
        try {
            // First save
            const saveRes = await fetch(`${API_BASE}api/requirements/${id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(preparePayload())
            });

            if (!saveRes.ok) {
                const saveData = await saveRes.json();
                throw new Error(saveData.message);
            }

            // Then submit
            const submitRes = await fetch(`${API_BASE}api/requirements/${id}/submit`, {
                method: "PATCH",
                headers: { Authorization: `Bearer ${token}` }
            });

            const submitData = await submitRes.json();
            if (submitRes.ok) {
                toast.success("Requirement submitted for review!");
                navigate("/agent/dashboard");
            } else {
                throw new Error(submitData.message);
            }
        } catch (err) {
            toast.error(err.message || "Failed to submit requirement");
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen pt-20 flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-blue-500"></div>
            </div>
        );
    }

    if (!canEdit) {
        return null;
    }

    const InputField = ({ label, name, type = "text", required = false, placeholder = "", ...props }) => (
        <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
                {label} {required && <span className="text-red-500">*</span>}
            </label>
            <input
                type={type}
                name={name}
                value={formData[name]}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder={placeholder}
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${errors[name] && touched[name] ? "border-red-500" : "border-gray-300"
                    }`}
                {...props}
            />
            {errors[name] && touched[name] && (
                <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    {errors[name]}
                </p>
            )}
        </div>
    );

    return (
        <div className="min-h-screen bg-gray-50 pt-20 pb-12">
            <div className="max-w-4xl mx-auto px-4">
                {/* Header */}
                <div className="mb-6">
                    <Link
                        to={`/agent/requirement/${id}`}
                        className="inline-flex items-center text-gray-600 hover:text-gray-800 mb-4"
                    >
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Back to Requirement
                    </Link>
                    <h1 className="text-2xl font-bold text-gray-800">Edit Requirement</h1>
                    <p className="text-gray-500">Update the requirement details</p>
                </div>

                {/* Form Sections */}
                <div className="space-y-6">
                    {/* Company Details */}
                    <div className="bg-white rounded-xl shadow-sm p-6">
                        <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <Building2 className="w-5 h-5 text-blue-500" />
                            Company Details
                        </h2>
                        <div className="grid md:grid-cols-2 gap-4">
                            <InputField label="Company Name" name="companyName" required placeholder="Enter company name" />
                            <InputField label="Contact Person" name="contactPerson" required placeholder="Person's name" />
                            <InputField label="Contact Phone" name="contactPhone" required placeholder="10-digit mobile number" />
                            <InputField label="Contact Email" name="contactEmail" type="email" placeholder="email@company.com" />
                        </div>
                    </div>

                    {/* Requirement Details */}
                    <div className="bg-white rounded-xl shadow-sm p-6">
                        <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <Briefcase className="w-5 h-5 text-blue-500" />
                            Requirement Details
                        </h2>
                        <div className="grid md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Service Type <span className="text-red-500">*</span>
                                </label>
                                <select
                                    name="serviceType"
                                    value={formData.serviceType}
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${errors.serviceType && touched.serviceType ? "border-red-500" : "border-gray-300"
                                        }`}
                                >
                                    <option value="">Select service type</option>
                                    {SERVICE_TYPES.map(type => (
                                        <option key={type} value={type}>{type}</option>
                                    ))}
                                </select>
                                {errors.serviceType && touched.serviceType && (
                                    <p className="text-red-500 text-sm mt-1">{errors.serviceType}</p>
                                )}
                            </div>
                            <InputField label="Number of Workers" name="numberOfWorkers" type="number" required min="1" />
                            <InputField label="Experience Required" name="experienceRequired" placeholder="e.g., 2+ years" />
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Gender Preference</label>
                                <select
                                    name="gender"
                                    value={formData.gender}
                                    onChange={handleChange}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="any">Any</option>
                                    <option value="male">Male</option>
                                    <option value="female">Female</option>
                                </select>
                            </div>
                            <InputField label="Minimum Age" name="ageMin" type="number" min="18" max="65" />
                            <InputField label="Maximum Age" name="ageMax" type="number" min="18" max="65" />
                        </div>
                    </div>

                    {/* Work Details */}
                    <div className="bg-white rounded-xl shadow-sm p-6">
                        <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <Clock className="w-5 h-5 text-blue-500" />
                            Work Details
                        </h2>
                        <div className="grid md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Work Type</label>
                                <select
                                    name="workType"
                                    value={formData.workType}
                                    onChange={handleChange}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="full-time">Full Time</option>
                                    <option value="part-time">Part Time</option>
                                    <option value="contract">Contract</option>
                                    <option value="temporary">Temporary</option>
                                </select>
                            </div>
                            <InputField label="Working Hours/Day" name="workingHoursPerDay" type="number" min="1" max="12" />
                            <InputField label="Working Days" name="workingDays" placeholder="e.g., Monday to Saturday" />
                            <InputField label="Shift Timing" name="shiftTiming" placeholder="e.g., 9 AM - 6 PM" />
                            <InputField label="Expected Start Date" name="expectedStartDate" type="date" />
                            <InputField label="Duration" name="duration" placeholder="e.g., 6 months, Permanent" />
                        </div>
                    </div>

                    {/* Compensation */}
                    <div className="bg-white rounded-xl shadow-sm p-6">
                        <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <IndianRupee className="w-5 h-5 text-blue-500" />
                            Compensation
                        </h2>
                        <div className="grid md:grid-cols-2 gap-4">
                            <InputField label="Salary Offered (₹)" name="salaryOffered" type="number" required min="1000" />
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Salary Type</label>
                                <select
                                    name="salaryType"
                                    value={formData.salaryType}
                                    onChange={handleChange}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="month">Per Month</option>
                                    <option value="day">Per Day</option>
                                    <option value="hour">Per Hour</option>
                                </select>
                            </div>
                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Additional Benefits</label>
                                <input
                                    type="text"
                                    name="additionalBenefits"
                                    value={formData.additionalBenefits}
                                    onChange={handleChange}
                                    placeholder="e.g., Food, Accommodation, Transport"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Location */}
                    <div className="bg-white rounded-xl shadow-sm p-6">
                        <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <MapPin className="w-5 h-5 text-blue-500" />
                            Work Location
                        </h2>
                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="md:col-span-2">
                                <InputField label="Address" name="address" required placeholder="Full work address" />
                            </div>
                            <InputField label="City" name="city" required placeholder="City name" />
                            <InputField label="State" name="state" required placeholder="State name" />
                            <InputField label="Pincode" name="pincode" placeholder="6-digit pincode" />
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Urgency</label>
                                <select
                                    name="urgency"
                                    value={formData.urgency}
                                    onChange={handleChange}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="low">Low - Flexible timeline</option>
                                    <option value="medium">Medium - Within 2 weeks</option>
                                    <option value="high">High - Within 1 week</option>
                                    <option value="urgent">Urgent - ASAP</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Additional Info */}
                    <div className="bg-white rounded-xl shadow-sm p-6">
                        <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <FileText className="w-5 h-5 text-blue-500" />
                            Additional Information
                        </h2>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                                <textarea
                                    name="description"
                                    value={formData.description}
                                    onChange={handleChange}
                                    rows={3}
                                    placeholder="Detailed description of the job role and responsibilities..."
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Special Requirements</label>
                                <textarea
                                    name="specialRequirements"
                                    value={formData.specialRequirements}
                                    onChange={handleChange}
                                    rows={2}
                                    placeholder="Any special skills, certifications, or requirements..."
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="mt-8 flex flex-wrap gap-4">
                    <button
                        onClick={handleSave}
                        disabled={submitting}
                        className="flex items-center gap-2 px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition disabled:opacity-50"
                    >
                        <Save className="w-4 h-4" />
                        {submitting ? "Saving..." : "Save Changes"}
                    </button>
                    <button
                        onClick={handleSaveAndSubmit}
                        disabled={submitting}
                        className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50"
                    >
                        <Send className="w-4 h-4" />
                        {submitting ? "Submitting..." : "Save & Submit for Review"}
                    </button>
                    <Link
                        to={`/agent/requirement/${id}`}
                        className="flex items-center gap-2 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                    >
                        Cancel
                    </Link>
                </div>
            </div>
        </div>
    );
}
