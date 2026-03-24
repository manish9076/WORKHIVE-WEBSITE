import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Mail, Lock, Eye, EyeOff, Loader2, UserCircle, Briefcase, AlertCircle, Clock, XCircle, CheckCircle } from "lucide-react";
import { validators } from '../utils/validation';

export default function LoginUser() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [statusInfo, setStatusInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || "/";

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

  const handleEmailChange = (value) => {
    setEmail(value);
    if (touched.email) {
      setErrors(prev => ({ ...prev, email: validateField('email', value) }));
    }
  };

  const handlePasswordChange = (value) => {
    setPassword(value);
    if (touched.password) {
      setErrors(prev => ({ ...prev, password: validateField('password', value) }));
    }
  };

  const handleBlur = (field, value) => {
    setTouched(prev => ({ ...prev, [field]: true }));
    setErrors(prev => ({ ...prev, [field]: validateField(field, value) }));
  };

  const validateForm = () => {
    const newErrors = {};
    const emailError = validateField('email', email);
    const passwordError = validateField('password', password);

    if (emailError) newErrors.email = emailError;
    if (passwordError) newErrors.password = passwordError;

    setErrors(newErrors);
    setTouched({ email: true, password: true });
    return Object.keys(newErrors).length === 0;
  };

  const getInputClass = (field, hasLeftIcon = false, hasRightIcon = false) => {
    const baseClass = `w-full py-3 border rounded-xl focus:ring-2 focus:border-transparent transition-all focus:bg-white`;
    const paddingClass = hasLeftIcon ? 'pl-12' : 'pl-4';
    const rightPadding = hasRightIcon ? 'pr-12' : 'pr-4';

    if (errors[field] && touched[field]) {
      return `${baseClass} ${paddingClass} ${rightPadding} border-red-300 focus:ring-red-500 bg-red-50`;
    }
    if (touched[field] && !errors[field]) {
      return `${baseClass} ${paddingClass} ${rightPadding} border-green-300 focus:ring-green-500 bg-gray-50`;
    }
    return `${baseClass} ${paddingClass} ${rightPadding} border-gray-200 focus:ring-blue-500 bg-gray-50`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setStatusInfo(null);

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const result = await login(email.trim(), password);

      if (result.success) {
        if (result.user.role === 'admin') {
          navigate('/admin');
        } else if (result.user.role === 'workseeker' || result.accountType === 'workseeker') {
          navigate('/workseeker/dashboard');
        } else if (result.user.role === 'agent') {
          navigate('/agent/dashboard');
        } else {
          navigate(from);
        }
      } else {
        if (result.accountType === 'workseeker' && result.status) {
          setStatusInfo({
            status: result.status,
            message: result.error
          });
        } else {
          setError(result.error || "Login failed");
        }
      }
    } catch (err) {
      console.error(err);
      setError("Something went wrong. Try again later.");
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-6 h-6 text-amber-500" />;
      case 'rejected':
        return <XCircle className="w-6 h-6 text-red-500" />;
      case 'suspended':
        return <AlertCircle className="w-6 h-6 text-orange-500" />;
      default:
        return <AlertCircle className="w-6 h-6 text-gray-500" />;
    }
  };

  const getStatusStyles = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-amber-50 border-amber-200 text-amber-800';
      case 'rejected':
        return 'bg-red-50 border-red-200 text-red-800';
      case 'suspended':
        return 'bg-orange-50 border-orange-200 text-orange-800';
      default:
        return 'bg-gray-50 border-gray-200 text-gray-800';
    }
  };

  return (
    <div className="min-h-screen pt-16 flex">
      {/* Left Side - Decorative */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-72 h-72 bg-white rounded-full blur-3xl"></div>
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-white rounded-full blur-3xl"></div>
        </div>

        {/* Content */}
        <div className="relative z-10 flex flex-col justify-center items-center p-12 text-white">
          <div className="mb-8">
            <div className="w-20 h-20 bg-white/20 rounded-2xl flex items-center justify-center mb-6">
              <Briefcase className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-4xl font-bold mb-4">Welcome to WorkHive</h1>
            <p className="text-xl text-blue-100 max-w-md">
              Your one-stop platform for home services. Book professionals or offer your skills.
            </p>
          </div>

          <div className="space-y-4 mt-8">
            <div className="flex items-center gap-3 text-blue-100">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <UserCircle className="w-5 h-5" />
              </div>
              <span>Book services as a customer</span>
            </div>
            <div className="flex items-center gap-3 text-blue-100">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <Briefcase className="w-5 h-5" />
              </div>
              <span>Offer services as a professional</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-gray-50">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl mb-4">
              <Briefcase className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-800">WorkHive</h1>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-gray-800">Sign In</h2>
              <p className="text-gray-500 mt-2">Welcome back! Please enter your details</p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3">
                <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}

            {/* Work Seeker Status Info */}
            {statusInfo && (
              <div className={`mb-6 p-4 border rounded-xl ${getStatusStyles(statusInfo.status)}`}>
                <div className="flex items-start gap-3">
                  {getStatusIcon(statusInfo.status)}
                  <div>
                    <h4 className="font-semibold capitalize">{statusInfo.status} Account</h4>
                    <p className="text-sm mt-1">{statusInfo.message}</p>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email Field */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Mail className={`w-5 h-5 ${errors.email && touched.email ? 'text-red-400' : touched.email && !errors.email ? 'text-green-500' : 'text-gray-400'}`} />
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => handleEmailChange(e.target.value)}
                    onBlur={() => handleBlur('email', email)}
                    className={getInputClass('email', true, false)}
                    placeholder="Enter your email"
                  />
                  {touched.email && !errors.email && email && (
                    <div className="absolute inset-y-0 right-0 pr-4 flex items-center">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                    </div>
                  )}
                </div>
                {errors.email && touched.email && (
                  <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                    <AlertCircle size={12} /> {errors.email}
                  </p>
                )}
              </div>

              {/* Password Field */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Lock className={`w-5 h-5 ${errors.password && touched.password ? 'text-red-400' : touched.password && !errors.password ? 'text-green-500' : 'text-gray-400'}`} />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => handlePasswordChange(e.target.value)}
                    onBlur={() => handleBlur('password', password)}
                    className={getInputClass('password', true, true)}
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                {errors.password && touched.password && (
                  <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                    <AlertCircle size={12} /> {errors.password}
                  </p>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 rounded-xl font-semibold hover:from-blue-700 hover:to-blue-800 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-blue-500/30"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  "Sign In"
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-white text-gray-500">Don't have an account?</span>
              </div>
            </div>

            {/* Sign Up Links */}
            <div className="space-y-3">
              <Link
                to="/signup"
                className="w-full flex items-center justify-center gap-2 py-3 px-4 border-2 border-gray-200 rounded-xl text-gray-700 font-medium hover:border-blue-500 hover:text-blue-600 transition-all"
              >
                <UserCircle className="w-5 h-5" />
                Sign up as Customer
              </Link>
              <Link
                to="/workseeker"
                className="w-full flex items-center justify-center gap-2 py-3 px-4 border-2 border-green-200 bg-green-50 rounded-xl text-green-700 font-medium hover:border-green-500 hover:bg-green-100 transition-all"
              >
                <Briefcase className="w-5 h-5" />
                Register as Service Provider
              </Link>
            </div>
          </div>

          {/* Footer */}
          <p className="text-center text-gray-500 text-sm mt-8">
            By signing in, you agree to our{" "}
            <a href="#" className="text-blue-600 hover:underline">Terms of Service</a>
            {" "}and{" "}
            <a href="#" className="text-blue-600 hover:underline">Privacy Policy</a>
          </p>
        </div>
      </div>
    </div>
  );
}
