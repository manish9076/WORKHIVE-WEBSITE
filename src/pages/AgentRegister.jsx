import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { validators, getPasswordStrength, formatPhoneNumber, formatName } from '../utils/validation';

const AgentRegister = () => {
    const [searchParams] = useSearchParams();
    const token = searchParams.get('token');
    const navigate = useNavigate();
    const { login } = useAuth();

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [validToken, setValidToken] = useState(false);
    const [email, setEmail] = useState('');

    const [formData, setFormData] = useState({
        name: '',
        password: '',
        confirmPassword: '',
        phone: ''
    });

    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});
    const [passwordStrength, setPasswordStrength] = useState({ score: 0, label: '', color: 'gray' });

    const API_BASE = import.meta.env.VITE_SERVER_ROUTE || 'http://localhost:8800/';

    useEffect(() => {
        if (!token) {
            setLoading(false);
            return;
        }

        const validateToken = async () => {
            try {
                const response = await fetch(`${API_BASE}api/agents/validate-invite/${token}`);
                const data = await response.json();

                if (response.ok && data.valid) {
                    setValidToken(true);
                    setEmail(data.email);
                } else {
                    toast.error(data.message || 'Invalid or expired invitation');
                }
            } catch (error) {
                console.error('Validation error:', error);
                toast.error('Failed to validate invitation');
            } finally {
                setLoading(false);
            }
        };

        validateToken();
    }, [token]);

    const validateField = (name, value) => {
        switch (name) {
            case 'name':
                return validators.required(value, 'Name') || validators.name(value);
            case 'phone':
                return validators.required(value, 'Phone number') || validators.phone(value);
            case 'password':
                return validators.required(value, 'Password') || validators.password(value, false);
            case 'confirmPassword':
                return validators.required(value, 'Confirm password') || validators.passwordMatch(formData.password, value);
            default:
                return null;
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        let formattedValue = value;

        if (name === 'name') {
            formattedValue = formatName(value);
        } else if (name === 'phone') {
            formattedValue = formatPhoneNumber(value);
        }

        setFormData(prev => ({ ...prev, [name]: formattedValue }));

        if (name === 'password') {
            setPasswordStrength(getPasswordStrength(formattedValue));
        }

        if (touched[name]) {
            const error = validateField(name, formattedValue);
            setErrors(prev => ({ ...prev, [name]: error }));
        }

        if (name === 'password' && touched.confirmPassword) {
            const confirmError = validators.passwordMatch(formattedValue, formData.confirmPassword);
            setErrors(prev => ({ ...prev, confirmPassword: confirmError }));
        }
    };

    const handleBlur = (e) => {
        const { name, value } = e.target;
        setTouched(prev => ({ ...prev, [name]: true }));
        const error = validateField(name, value);
        setErrors(prev => ({ ...prev, [name]: error }));
    };

    const validateForm = () => {
        const newErrors = {};
        Object.keys(formData).forEach(key => {
            const error = validateField(key, formData[key]);
            if (error) newErrors[key] = error;
        });
        setErrors(newErrors);
        setTouched({ name: true, phone: true, password: true, confirmPassword: true });
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            toast.error('Please fix the errors before submitting');
            return;
        }

        setSubmitting(true);

        try {
            const response = await fetch(`${API_BASE}api/agents/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    token,
                    name: formData.name.trim(),
                    password: formData.password,
                    phone: formData.phone
                })
            });

            const data = await response.json();

            if (response.ok) {
                toast.success('Registration successful!');
                await login(email, formData.password);
                navigate('/agent/dashboard');
            } else {
                toast.error(data.message || 'Registration failed');
            }
        } catch (error) {
            console.error('Registration error:', error);
            toast.error('Server error during registration');
        } finally {
            setSubmitting(false);
        }
    };

    const getInputClass = (fieldName) => {
        const baseClass = "appearance-none block w-full px-3 py-2 border rounded-md shadow-sm placeholder-gray-400 focus:outline-none sm:text-sm";
        if (errors[fieldName] && touched[fieldName]) {
            return `${baseClass} border-red-300 focus:ring-red-500 focus:border-red-500`;
        }
        if (touched[fieldName] && !errors[fieldName] && formData[fieldName]) {
            return `${baseClass} border-green-300 focus:ring-green-500 focus:border-green-500`;
        }
        return `${baseClass} border-gray-300 focus:ring-blue-500 focus:border-blue-500`;
    };

    const getStrengthColor = (score) => {
        const colors = ['bg-gray-200', 'bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-lime-500', 'bg-green-500'];
        return colors[score] || colors[0];
    };

    if (loading) {
        return (
            <div className="min-h-screen pt-16 flex items-center justify-center bg-gray-50">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
        );
    }

    if (!token || !validToken) {
        return (
            <div className="min-h-screen pt-16 flex items-center justify-center bg-gray-50 px-4">
                <div className="max-w-md w-full bg-white rounded-lg shadow-md p-8 text-center">
                    <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
                        <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    </div>
                    <h3 className="text-lg font-medium text-gray-900">Invalid Invitation</h3>
                    <p className="mt-2 text-sm text-gray-500">
                        The invitation link is invalid or has expired. Please ask the administrator for a new invitation.
                    </p>
                    <div className="mt-6">
                        <button
                            onClick={() => navigate('/')}
                            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                        >
                            Go Home
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 pt-16 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
            <div className="sm:mx-auto sm:w-full sm:max-w-md">
                <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
                    Join WorkHive as Agent
                </h2>
                <p className="mt-2 text-center text-sm text-gray-600">
                    Complete your registration for {email}
                </p>
            </div>

            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
                <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
                    <form className="space-y-6" onSubmit={handleSubmit} noValidate>
                        {/* Name Field */}
                        <div>
                            <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                                Full Name <span className="text-red-500">*</span>
                            </label>
                            <div className="mt-1">
                                <input
                                    id="name"
                                    name="name"
                                    type="text"
                                    value={formData.name}
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    placeholder="Enter your full name"
                                    maxLength={50}
                                    className={getInputClass('name')}
                                />
                            </div>
                            {errors.name && touched.name && (
                                <p className="mt-1 text-sm text-red-600">{errors.name}</p>
                            )}
                            <p className="mt-1 text-xs text-gray-500">Only letters, 2-50 characters</p>
                        </div>

                        {/* Phone Field */}
                        <div>
                            <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
                                Phone Number <span className="text-red-500">*</span>
                            </label>
                            <div className="mt-1 relative">
                                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-500">+91</span>
                                <input
                                    id="phone"
                                    name="phone"
                                    type="tel"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    placeholder="9876543210"
                                    maxLength={10}
                                    className={`${getInputClass('phone')} pl-12`}
                                />
                            </div>
                            {errors.phone && touched.phone && (
                                <p className="mt-1 text-sm text-red-600">{errors.phone}</p>
                            )}
                            <p className="mt-1 text-xs text-gray-500">10-digit Indian mobile number</p>
                        </div>

                        {/* Password Field */}
                        <div>
                            <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                                Password <span className="text-red-500">*</span>
                            </label>
                            <div className="mt-1">
                                <input
                                    id="password"
                                    name="password"
                                    type="password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    placeholder="Create a strong password"
                                    className={getInputClass('password')}
                                />
                            </div>
                            {formData.password && (
                                <div className="mt-2">
                                    <div className="flex gap-1 mb-1">
                                        {[1, 2, 3, 4, 5].map((level) => (
                                            <div
                                                key={level}
                                                className={`h-1 flex-1 rounded ${level <= passwordStrength.score ? getStrengthColor(passwordStrength.score) : 'bg-gray-200'}`}
                                            />
                                        ))}
                                    </div>
                                    <p className={`text-xs ${passwordStrength.score >= 4 ? 'text-green-600' : passwordStrength.score >= 3 ? 'text-yellow-600' : 'text-red-600'}`}>
                                        {passwordStrength.label}
                                    </p>
                                </div>
                            )}
                            {errors.password && touched.password && (
                                <p className="mt-1 text-sm text-red-600">{errors.password}</p>
                            )}
                            <p className="mt-1 text-xs text-gray-500">Min 8 chars: uppercase, lowercase, number & special char</p>
                        </div>

                        {/* Confirm Password Field */}
                        <div>
                            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
                                Confirm Password <span className="text-red-500">*</span>
                            </label>
                            <div className="mt-1">
                                <input
                                    id="confirmPassword"
                                    name="confirmPassword"
                                    type="password"
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    placeholder="Confirm your password"
                                    className={getInputClass('confirmPassword')}
                                />
                            </div>
                            {errors.confirmPassword && touched.confirmPassword && (
                                <p className="mt-1 text-sm text-red-600">{errors.confirmPassword}</p>
                            )}
                            {!errors.confirmPassword && formData.confirmPassword && formData.password === formData.confirmPassword && (
                                <p className="mt-1 text-sm text-green-600 flex items-center gap-1">
                                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                    </svg>
                                    Passwords match
                                </p>
                            )}
                        </div>

                        {/* Submit Button */}
                        <div>
                            <button
                                type="submit"
                                disabled={submitting}
                                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {submitting ? (
                                    <>
                                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Registering...
                                    </>
                                ) : (
                                    'Register Account'
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default AgentRegister;
