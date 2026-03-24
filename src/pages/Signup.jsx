import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Eye, EyeOff, AlertCircle, CheckCircle } from "lucide-react";
import { validators, getPasswordStrength, formatName } from '../utils/validation';

function Signup() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [passwordStrength, setPasswordStrength] = useState({ score: 0, label: '' });

  const { signup } = useAuth();
  const navigate = useNavigate();

  const validateField = (fieldName, value) => {
    switch (fieldName) {
      case 'name':
        return validators.required(value, 'Name') || validators.name(value);
      case 'email':
        return validators.required(value, 'Email') || validators.email(value);
      case 'password':
        return validators.required(value, 'Password') || validators.password(value);
      case 'confirmPassword':
        return validators.required(value, 'Confirm password') || validators.passwordMatch(password, value);
      default:
        return null;
    }
  };

  const handleNameChange = (value) => {
    const formattedName = formatName(value);
    setName(formattedName);
    if (touched.name) {
      setErrors(prev => ({ ...prev, name: validateField('name', formattedName) }));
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
    setPasswordStrength(getPasswordStrength(value));
    if (touched.password) {
      setErrors(prev => ({ ...prev, password: validateField('password', value) }));
    }
    if (touched.confirmPassword && confirmPassword) {
      setErrors(prev => ({ ...prev, confirmPassword: validators.passwordMatch(value, confirmPassword) }));
    }
  };

  const handleConfirmPasswordChange = (value) => {
    setConfirmPassword(value);
    if (touched.confirmPassword) {
      setErrors(prev => ({ ...prev, confirmPassword: validateField('confirmPassword', value) }));
    }
  };

  const handleBlur = (field, value) => {
    setTouched(prev => ({ ...prev, [field]: true }));
    setErrors(prev => ({ ...prev, [field]: validateField(field, value) }));
  };

  const validateForm = () => {
    const newErrors = {};
    const nameError = validateField('name', name);
    const emailError = validateField('email', email);
    const passwordError = validateField('password', password);
    const confirmPasswordError = validateField('confirmPassword', confirmPassword);

    if (nameError) newErrors.name = nameError;
    if (emailError) newErrors.email = emailError;
    if (passwordError) newErrors.password = passwordError;
    if (confirmPasswordError) newErrors.confirmPassword = confirmPasswordError;

    setErrors(newErrors);
    setTouched({ name: true, email: true, password: true, confirmPassword: true });
    return Object.keys(newErrors).length === 0;
  };

  const getInputClass = (field) => {
    const baseClass = "w-full mt-1 px-3 py-2 border rounded-lg focus:outline-none focus:ring-2";
    if (errors[field] && touched[field]) {
      return `${baseClass} border-red-500 focus:ring-red-500`;
    }
    if (touched[field] && !errors[field]) {
      return `${baseClass} border-green-500 focus:ring-green-500`;
    }
    return `${baseClass} border-gray-300 focus:ring-blue-500`;
  };

  const getStrengthColor = (score) => {
    const colors = ['bg-gray-200', 'bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-lime-500', 'bg-green-500'];
    return colors[score] || colors[0];
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const result = await signup(name.trim(), email.trim(), password);

      if (result.success) {
        if (result.user.role === 'admin') {
          navigate('/admin');
        } else {
          navigate('/');
        }
      } else {
        setError(result.error || "Signup failed");
      }
    } catch (err) {
      console.error(err);
      setError("Something went wrong. Try again later.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex justify-center items-center bg-gray-300 min-h-screen pt-20 py-8">
      <div className="bg-white p-6 rounded-lg shadow-lg w-full max-w-sm">
        <h2 className="text-2xl font-bold mb-4 text-center">Register</h2>

        {error && (
          <p className="text-red-600 text-sm mb-3 text-center flex items-center justify-center gap-1">
            <AlertCircle size={16} /> {error}
          </p>
        )}

        <form onSubmit={handleSubmit}>
          {/* Name Field */}
          <div className="mb-4">
            <label className="font-semibold">
              Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="Enter your full name"
              className={getInputClass('name')}
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              onBlur={() => handleBlur('name', name)}
              maxLength={50}
              autoComplete="off"
            />
            {errors.name && touched.name && (
              <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                <AlertCircle size={12} /> {errors.name}
              </p>
            )}
            {!errors.name && touched.name && name && (
              <p className="text-green-500 text-xs mt-1 flex items-center gap-1">
                <CheckCircle size={12} /> Looks good!
              </p>
            )}
          </div>

          {/* Email Field */}
          <div className="mb-4">
            <label className="font-semibold">
              Email <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              placeholder="Enter your email"
              className={getInputClass('email')}
              value={email}
              onChange={(e) => handleEmailChange(e.target.value)}
              onBlur={() => handleBlur('email', email)}
              autoComplete="off"
            />
            {errors.email && touched.email && (
              <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                <AlertCircle size={12} /> {errors.email}
              </p>
            )}
            {!errors.email && touched.email && email && (
              <p className="text-green-500 text-xs mt-1 flex items-center gap-1">
                <CheckCircle size={12} /> Valid email format
              </p>
            )}
          </div>

          {/* Password Field */}
          <div className="mb-4">
            <label className="font-semibold">
              Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Min 8 chars, mixed case, number, special"
                className={`${getInputClass('password')} pr-10`}
                value={password}
                onChange={(e) => handlePasswordChange(e.target.value)}
                onBlur={() => handleBlur('password', password)}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 mt-0.5"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.password && touched.password && (
              <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                <AlertCircle size={12} /> {errors.password}
              </p>
            )}
            {password && (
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

          {/* Confirm Password Field */}
          <div className="mb-4">
            <label className="font-semibold">
              Confirm Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Re-enter password"
                className={`${getInputClass('confirmPassword')} pr-10`}
                value={confirmPassword}
                onChange={(e) => handleConfirmPasswordChange(e.target.value)}
                onBlur={() => handleBlur('confirmPassword', confirmPassword)}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 mt-0.5"
              >
                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.confirmPassword && touched.confirmPassword && (
              <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                <AlertCircle size={12} /> {errors.confirmPassword}
              </p>
            )}
            {!errors.confirmPassword && touched.confirmPassword && confirmPassword && password === confirmPassword && (
              <p className="text-green-500 text-xs mt-1 flex items-center gap-1">
                <CheckCircle size={12} /> Passwords match
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Creating Account..." : "Register"}
          </button>
        </form>

        <p className="mt-4 text-center text-sm">Already have an account?</p>

        <Link
          to="/loginuser"
          className="block text-center w-full mt-2 py-2 border rounded-lg bg-gray-100 hover:bg-gray-200 transition"
        >
          Login
        </Link>
      </div>
    </div>
  );
}

export default Signup;
