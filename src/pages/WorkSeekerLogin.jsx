import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Mail, Eye, EyeOff, Loader2, Briefcase, AlertCircle, CheckCircle, Lock } from "lucide-react";
import { validators } from '../utils/validation';

export default function WorkSeekerLogin() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const [formData, setFormData] = useState({
        email: "",
        password: "",
    });

    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});

    const validateField = (field, value) => {
        switch (field) {
            case 'email':
                return validators.required(value, 'Email') || validators.email(value);
            case 'password':
                return validators.required(value, 'Password');
            default:
                return null;
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));

        if (touched[name]) {
            setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
        }
    };

    const handleBlur = (field) => {
        setTouched((prev) => ({ ...prev, [field]: true }));
        setErrors((prev) => ({ ...prev, [field]: validateField(field, formData[field]) }));
    };

    const validateForm = () => {
        const newErrors = {};
        const emailError = validateField('email', formData.email);
        const passwordError = validateField('password', formData.password);

        if (emailError) newErrors.email = emailError;
        if (passwordError) newErrors.password = passwordError;

        setErrors(newErrors);
        setTouched({ email: true, password: true });
        return Object.keys(newErrors).length === 0;
    };

    const getInputClass = (field, hasIcon = false) => {
        const baseClass = `w-full border rounded-lg px-4 py-3 focus:ring-2 focus:outline-none transition ${hasIcon ? 'pr-10' : ''}`;
        if (errors[field] && touched[field]) {
            return `${baseClass} border-red-500 focus:ring-red-400`;
        }
        if (touched[field] && !errors[field]) {
            return `${baseClass} border-green-500 focus:ring-green-400`;
        }
        return `${baseClass} border-gray-300 focus:ring-blue-400`;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        setLoading(true);

        try {
            const res = await fetch("http://localhost:8800/api/workseeker/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    email: formData.email.trim(),
                    password: formData.password
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.message || "Login failed");
            }

            localStorage.setItem("workSeekerToken", data.token);
            localStorage.setItem("workSeeker", JSON.stringify(data.workSeeker));

            toast.success("Login successful!");
            navigate("/workseeker/dashboard");
        } catch (error) {
            toast.error(error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 pt-20 flex items-center justify-center px-4 py-12">
            <div className="w-full max-w-md">
                <div className="bg-white shadow-xl rounded-2xl overflow-hidden">
                    {/* Header */}
                    <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-8 text-white text-center">
                        <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Briefcase size={32} />
                        </div>
                        <h2 className="text-2xl font-bold">Work Seeker Login</h2>
                        <p className="text-blue-100 mt-2">
                            Access your dashboard and manage jobs
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="p-8 space-y-6">
                        {/* Email */}
                        <div>
                            <label className="flex items-center gap-2 text-gray-700 mb-2 font-medium">
                                <Mail size={18} /> Email Address <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                onBlur={() => handleBlur('email')}
                                placeholder="Enter your email"
                                className={getInputClass('email')}
                            />
                            {errors.email && touched.email && (
                                <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                                    <AlertCircle size={14} /> {errors.email}
                                </p>
                            )}
                            {!errors.email && touched.email && formData.email && (
                                <p className="text-green-500 text-sm mt-1 flex items-center gap-1">
                                    <CheckCircle size={14} /> Valid email format
                                </p>
                            )}
                        </div>

                        {/* Password */}
                        <div>
                            <label className="flex items-center gap-2 text-gray-700 mb-2 font-medium">
                                <Lock size={18} /> Password <span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                                <input
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    onBlur={() => handleBlur('password')}
                                    placeholder="Enter your password"
                                    className={getInputClass('password', true)}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                                >
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                            {errors.password && touched.password && (
                                <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                                    <AlertCircle size={14} /> {errors.password}
                                </p>
                            )}
                        </div>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="animate-spin" size={20} />
                                    Logging in...
                                </>
                            ) : (
                                "Login"
                            )}
                        </button>

                        {/* Register Link */}
                        <p className="text-center text-gray-600">
                            Don't have an account?{" "}
                            <Link
                                to="/workseeker"
                                className="text-blue-600 hover:underline font-medium"
                            >
                                Register here
                            </Link>
                        </p>

                        {/* Pending Verification Notice */}
                        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                            <p className="text-amber-800 text-sm text-center">
                                <strong>Note:</strong> If your account is pending verification,
                                you won't be able to accept jobs until an admin approves your
                                profile.
                            </p>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}
