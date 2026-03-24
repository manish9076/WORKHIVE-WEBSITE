import React, { useState, useRef, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import {
  User, Mail, Phone, MapPin, Briefcase, FileText,
  Upload, Eye, EyeOff, CheckCircle, Loader2, X, AlertCircle
} from "lucide-react";
import { validators, getPasswordStrength, formatPhoneNumber, formatName } from '../utils/validation';

export default function WorkSeeker() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const API_BASE = import.meta.env.VITE_SERVER_ROUTE || 'http://localhost:8800/';
  const fileInputRef = useRef(null);
  const photoInputRef = useRef(null);

  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
    address: "",
    services: [],
    experience: "",
    bio: "",
    resume: null,
    photo: null,
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [passwordStrength, setPasswordStrength] = useState({ score: 0, label: '' });

  // Fetch available services
  useEffect(() => {
    const fetchServices = async () => {
      try {
        const res = await fetch("http://localhost:8800/api/services");
        const data = await res.json();
        setServices(data.services || []);
      } catch (error) {
        toast.error("Failed to load services");
        setServices([]);
      } finally {
        setServicesLoading(false);
      }
    };
    fetchServices();
  }, []);

  const validateField = (name, value) => {
    switch (name) {
      case 'name':
        return validators.required(value, 'Name') || validators.name(value);
      case 'email':
        return validators.required(value, 'Email') || validators.email(value);
      case 'password':
        return validators.required(value, 'Password') || validators.password(value);
      case 'confirmPassword':
        return validators.required(value, 'Confirm password') || validators.passwordMatch(formData.password, value);
      case 'phone':
        return validators.required(value, 'Phone number') || validators.phone(value);
      case 'address':
        return validators.required(value, 'Address') || validators.address(value);
      case 'experience':
        return validators.required(value, 'Experience') || validators.experience(value);
      case 'bio':
        return validators.bio(value);
      case 'services':
        return validators.services(value);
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
    } else if (name === 'experience') {
      formattedValue = value.replace(/[^0-9]/g, '').slice(0, 2);
    }

    setFormData((prev) => ({
      ...prev,
      [name]: formattedValue,
    }));

    if (name === 'password') {
      setPasswordStrength(getPasswordStrength(formattedValue));
    }

    if (touched[name]) {
      const error = validateField(name, formattedValue);
      setErrors((prev) => ({ ...prev, [name]: error }));
    }

    // Re-validate confirmPassword when password changes
    if (name === 'password' && touched.confirmPassword) {
      const confirmError = validators.passwordMatch(formattedValue, formData.confirmPassword);
      setErrors((prev) => ({ ...prev, confirmPassword: confirmError }));
    }
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const value = formData[field];
    const error = validateField(field, value);
    setErrors((prev) => ({ ...prev, [field]: error }));
  };

  const handleServiceToggle = (serviceId) => {
    const newServices = formData.services.includes(serviceId)
      ? formData.services.filter((id) => id !== serviceId)
      : [...formData.services, serviceId];

    setFormData((prev) => ({
      ...prev,
      services: newServices,
    }));

    if (touched.services) {
      const error = validators.services(newServices);
      setErrors((prev) => ({ ...prev, services: error }));
    }
  };

  const handleFileChange = (e, fieldName) => {
    const file = e.target.files[0];
    if (!file) return;

    const maxSize = fieldName === "resume" ? 10 * 1024 * 1024 : 5 * 1024 * 1024; // 10MB for resume, 5MB for photo
    const allowedTypes = fieldName === "resume"
      ? ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]
      : ["image/jpeg", "image/png", "image/webp"];

    if (file.size > maxSize) {
      toast.error(`File size must be less than ${fieldName === "resume" ? "10MB" : "5MB"}`);
      e.target.value = "";
      return;
    }

    if (!allowedTypes.includes(file.type)) {
      toast.error(`Invalid file type. ${fieldName === "resume" ? "Please upload PDF or DOC" : "Please upload an image"}`);
      e.target.value = "";
      return;
    }

    // Convert to base64
    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData((prev) => ({
        ...prev,
        [fieldName]: reader.result,
      }));
    };
    reader.readAsDataURL(file);
  };

  const removeFile = (fieldName) => {
    setFormData((prev) => ({
      ...prev,
      [fieldName]: null,
    }));
    if (fieldName === "resume" && fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    if (fieldName === "photo" && photoInputRef.current) {
      photoInputRef.current.value = "";
    }
  };

  const validateForm = () => {
    const newErrors = {};
    const fieldsToValidate = ['name', 'email', 'password', 'confirmPassword', 'phone', 'address', 'experience', 'services'];

    fieldsToValidate.forEach(field => {
      const value = field === 'services' ? formData.services : formData[field];
      const error = validateField(field, value);
      if (error) newErrors[field] = error;
    });

    // Mark all fields as touched
    const allTouched = {};
    fieldsToValidate.forEach(field => allTouched[field] = true);
    setTouched(allTouched);

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const getInputClass = (field, hasPrefix = false) => {
    const baseClass = `w-full border rounded-lg px-4 py-3 focus:ring-2 focus:outline-none transition ${hasPrefix ? 'pl-14' : ''}`;
    if (errors[field] && touched[field]) {
      return `${baseClass} border-red-500 focus:ring-red-400`;
    }
    if (touched[field] && !errors[field]) {
      return `${baseClass} border-green-500 focus:ring-green-400`;
    }
    return `${baseClass} border-gray-300 focus:ring-blue-400`;
  };

  const getStrengthColor = (score) => {
    const colors = ['bg-gray-200', 'bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-lime-500', 'bg-green-500'];
    return colors[score] || colors[0];
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error("Please fix the errors in the form");
      return;
    }

    setLoading(true);

    try {
      const submitData = {
        name: formData.name,
        email: formData.email,
        password: formData.password,
        phone: formData.phone,
        address: formData.address,
        services: formData.services,
        experience: parseInt(formData.experience),
        bio: formData.bio,
        resume: formData.resume,
        photo: formData.photo,
      };

      const token = localStorage.getItem('token');
      const headers = {
        "Content-Type": "application/json",
      };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const res = await fetch(`${API_BASE}api/workseeker/register`, {
        method: "POST",
        headers: headers,
        body: JSON.stringify(submitData),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Registration failed");
      }

      toast.success("Registration successful! Your application is under review.");

      if (user?.role === 'agent') {
        navigate("/agent/dashboard");
      } else {
        navigate("/loginuser");
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 pt-20 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white shadow-xl rounded-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-6 text-white">
            <h2 className="text-3xl font-bold text-center">Work Seeker Registration</h2>
            <p className="text-center text-blue-100 mt-2">
              Join our platform and start getting work opportunities
            </p>
          </div>

          <form onSubmit={handleSubmit} className="p-8 space-y-6">
            {/* Name */}
            <div>
              <label className="flex items-center gap-2 text-gray-700 mb-2 font-medium">
                <User size={18} /> Full Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                onBlur={() => handleBlur('name')}
                placeholder="Enter your full name"
                maxLength={50}
                className={getInputClass('name')}
              />
              {errors.name && touched.name && (
                <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                  <AlertCircle size={14} /> {errors.name}
                </p>
              )}
              {!errors.name && touched.name && formData.name && (
                <p className="text-green-500 text-sm mt-1 flex items-center gap-1">
                  <CheckCircle size={14} /> Name looks good
                </p>
              )}
            </div>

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
                placeholder="Enter your email address"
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

            {/* Password Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-gray-700 mb-2 font-medium">
                  Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    onBlur={() => handleBlur('password')}
                    placeholder="Min 8 chars, mixed case"
                    className={`${getInputClass('password')} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.password && touched.password && (
                  <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                    <AlertCircle size={14} /> {errors.password}
                  </p>
                )}
                {formData.password && (
                  <div className="mt-2">
                    <div className="flex gap-1 mb-1">
                      {[1, 2, 3, 4, 5].map((level) => (
                        <div
                          key={level}
                          className={`h-1 flex-1 rounded ${level <= passwordStrength.score
                            ? getStrengthColor(passwordStrength.score)
                            : 'bg-gray-200'
                            }`}
                        />
                      ))}
                    </div>
                    <p className={`text-xs ${passwordStrength.score <= 2 ? 'text-red-500' :
                      passwordStrength.score <= 3 ? 'text-yellow-500' : 'text-green-500'
                      }`}>
                      {passwordStrength.label}
                    </p>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-gray-700 mb-2 font-medium">
                  Confirm Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    onBlur={() => handleBlur('confirmPassword')}
                    placeholder="Re-enter password"
                    className={`${getInputClass('confirmPassword')} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
                  >
                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.confirmPassword && touched.confirmPassword && (
                  <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                    <AlertCircle size={14} /> {errors.confirmPassword}
                  </p>
                )}
                {!errors.confirmPassword && touched.confirmPassword && formData.confirmPassword && formData.password === formData.confirmPassword && (
                  <p className="text-green-500 text-sm mt-1 flex items-center gap-1">
                    <CheckCircle size={14} /> Passwords match
                  </p>
                )}
              </div>
            </div>

            {/* Phone */}
            <div>
              <label className="flex items-center gap-2 text-gray-700 mb-2 font-medium">
                <Phone size={18} /> Phone Number <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 text-sm">+91</span>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  onBlur={() => handleBlur('phone')}
                  placeholder="9876543210"
                  maxLength={10}
                  className={getInputClass('phone', true)}
                />
              </div>
              {errors.phone && touched.phone && (
                <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                  <AlertCircle size={14} /> {errors.phone}
                </p>
              )}
              {!errors.phone && touched.phone && formData.phone && (
                <p className="text-green-500 text-sm mt-1 flex items-center gap-1">
                  <CheckCircle size={14} /> Valid phone number
                </p>
              )}
            </div>

            {/* Address */}
            <div>
              <label className="flex items-center gap-2 text-gray-700 mb-2 font-medium">
                <MapPin size={18} /> Address <span className="text-red-500">*</span>
              </label>
              <textarea
                name="address"
                value={formData.address}
                onChange={handleChange}
                onBlur={() => handleBlur('address')}
                placeholder="Enter your full address (minimum 1 characters)"
                rows={2}
                maxLength={200}
                className={`${getInputClass('address')} resize-none`}
              />
              <div className="flex justify-between items-center mt-1">
                {errors.address && touched.address ? (
                  <p className="text-red-500 text-sm flex items-center gap-1">
                    <AlertCircle size={14} /> {errors.address}
                  </p>
                ) : (
                  <span></span>
                )}
                <span className="text-xs text-gray-400">{formData.address.length}/200</span>
              </div>
            </div>

            {/* Services Selection */}
            <div>
              <label className="flex items-center gap-2 text-gray-700 mb-2 font-medium">
                <Briefcase size={18} /> Services You Can Provide <span className="text-red-500">*</span>
              </label>
              <p className="text-gray-500 text-sm mb-3">Select all services you are skilled in (minimum 1)</p>

              {servicesLoading ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="animate-spin text-blue-600" size={24} />
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {services.map((service) => (
                    <button
                      key={service._id}
                      type="button"
                      onClick={() => handleServiceToggle(service._id)}
                      onBlur={() => setTouched(prev => ({ ...prev, services: true }))}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg border-2 transition-all ${formData.services.includes(service._id)
                        ? "border-blue-500 bg-blue-50 text-blue-700"
                        : "border-gray-200 hover:border-gray-300"
                        }`}
                    >
                      {formData.services.includes(service._id) && (
                        <CheckCircle size={16} className="text-blue-500" />
                      )}
                      <span className="text-sm font-medium truncate">{service.title}</span>
                    </button>
                  ))}
                </div>
              )}
              {errors.services && touched.services && (
                <p className="text-red-500 text-sm mt-2 flex items-center gap-1">
                  <AlertCircle size={14} /> {errors.services}
                </p>
              )}
              {!errors.services && touched.services && formData.services.length > 0 && (
                <p className="text-green-500 text-sm mt-2 flex items-center gap-1">
                  <CheckCircle size={14} /> {formData.services.length} service(s) selected
                </p>
              )}
            </div>

            {/* Experience */}
            <div>
              <label className="flex items-center gap-2 text-gray-700 mb-2 font-medium">
                <Briefcase size={18} /> Experience (in years) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="experience"
                value={formData.experience}
                onChange={handleChange}
                onBlur={() => handleBlur('experience')}
                placeholder="0-50"
                maxLength={2}
                className={getInputClass('experience')}
              />
              {errors.experience && touched.experience && (
                <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                  <AlertCircle size={14} /> {errors.experience}
                </p>
              )}
              {!errors.experience && touched.experience && formData.experience && (
                <p className="text-green-500 text-sm mt-1 flex items-center gap-1">
                  <CheckCircle size={14} /> Valid experience
                </p>
              )}
              <p className="text-xs text-gray-500 mt-1">Enter years of professional experience (0-50)</p>
            </div>

            {/* Bio */}
            <div>
              <label className="flex items-center gap-2 text-gray-700 mb-2 font-medium">
                <FileText size={18} /> About You (Optional)
              </label>
              <textarea
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                onBlur={() => handleBlur('bio')}
                placeholder="Tell us about yourself, your skills, and experience..."
                rows={3}
                maxLength={500}
                className={`${getInputClass('bio')} resize-none`}
              />
              <div className="flex justify-between items-center mt-1">
                {errors.bio && touched.bio ? (
                  <p className="text-red-500 text-sm flex items-center gap-1">
                    <AlertCircle size={14} /> {errors.bio}
                  </p>
                ) : (
                  <span className="text-xs text-gray-500">Optional - max 500 characters</span>
                )}
                <span className="text-xs text-gray-400">{formData.bio.length}/500</span>
              </div>
            </div>

            {/* Profile Photo */}
            <div>
              <label className="flex items-center gap-2 text-gray-700 mb-2 font-medium">
                <Upload size={18} /> Profile Photo (Optional)
              </label>
              {formData.photo ? (
                <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
                  <img
                    src={formData.photo}
                    alt="Profile preview"
                    className="w-20 h-20 rounded-full object-cover"
                  />
                  <div className="flex-1">
                    <p className="text-sm text-gray-600">Photo uploaded successfully</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFile("photo")}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                  >
                    <X size={18} />
                  </button>
                </div>
              ) : (
                <input
                  type="file"
                  ref={photoInputRef}
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handleFileChange(e, "photo")}
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-white file:bg-blue-600 hover:file:bg-blue-700 file:cursor-pointer"
                />
              )}
              <p className="text-gray-500 text-xs mt-1">Max 2MB, JPG/PNG/WebP</p>
            </div>

            {/* Resume */}
            <div>
              <label className="flex items-center gap-2 text-gray-700 mb-2 font-medium">
                <FileText size={18} /> Resume (Optional)
              </label>
              {formData.resume ? (
                <div className="flex items-center gap-4 p-4 bg-green-50 rounded-lg">
                  <FileText className="text-green-600" size={32} />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-green-700">Resume uploaded successfully</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFile("resume")}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                  >
                    <X size={18} />
                  </button>
                </div>
              ) : (
                <input
                  type="file"
                  ref={fileInputRef}
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => handleFileChange(e, "resume")}
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-white file:bg-green-600 hover:file:bg-green-700 file:cursor-pointer"
                />
              )}
              <p className="text-gray-500 text-xs mt-1">Max 5MB, PDF/DOC/DOCX</p>
            </div>

            {/* Info Box */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-blue-800 text-sm">
                <strong>Note:</strong> After registration, your profile will be reviewed by our admin team.
                Once verified, you will be able to receive and accept job assignments.
              </p>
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
                  Submitting...
                </>
              ) : (
                "Submit Application"
              )}
            </button>

            {/* Login Link */}
            <p className="text-center text-gray-600">
              Already registered?{" "}
              <Link to="/loginuser" className="text-blue-600 hover:underline font-medium">
                Login here
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
