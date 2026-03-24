// Validation utility functions for form inputs

// Validation rules and patterns
export const patterns = {
    email: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
    phone: /^[6-9]\d{9}$/, // Indian phone numbers start with 6-9
    password: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
    name: /^[a-zA-Z\s]{2,50}$/,
    pincode: /^[1-9][0-9]{5}$/, // Indian pincode
    onlyNumbers: /^\d+$/,
    onlyLetters: /^[a-zA-Z\s]+$/,
    alphanumeric: /^[a-zA-Z0-9\s]+$/,
};

// Validation messages
export const messages = {
    required: (field) => `${field} is required`,
    minLength: (field, min) => `${field} must be at least ${min} characters`,
    maxLength: (field, max) => `${field} cannot exceed ${max} characters`,
    email: 'Please enter a valid email address',
    phone: 'Please enter a valid 10-digit Indian phone number',
    password: 'Password must be 8+ chars with uppercase, lowercase, number & special character',
    passwordSimple: 'Password must be at least 6 characters',
    passwordMatch: 'Passwords do not match',
    name: 'Name should only contain letters (2-50 characters)',
    pincode: 'Please enter a valid 6-digit pincode',
    address: 'Address must be between 10 and 200 characters',
    experience: 'Experience must be between 0 and 50 years',
    bio: 'Bio cannot exceed 500 characters',
    services: 'Please select at least one service',
    file: {
        size: (max) => `File size must be less than ${max}MB`,
        type: (types) => `Invalid file type. Allowed: ${types}`,
    },
};

// Individual validators
export const validators = {
    required: (value, fieldName) => {
        if (!value || (typeof value === 'string' && !value.trim())) {
            return messages.required(fieldName);
        }
        return null;
    },

    minLength: (value, min, fieldName) => {
        if (value && value.length < min) {
            return messages.minLength(fieldName, min);
        }
        return null;
    },

    maxLength: (value, max, fieldName) => {
        if (value && value.length > max) {
            return messages.maxLength(fieldName, max);
        }
        return null;
    },

    email: (value) => {
        if (value && !patterns.email.test(value)) {
            return messages.email;
        }
        return null;
    },

    phone: (value) => {
        if (!value) return null;
        const cleaned = value.replace(/\D/g, '');
        if (cleaned.length !== 10 || !patterns.phone.test(cleaned)) {
            return messages.phone;
        }
        return null;
    },

    password: (value, simple = false) => {
        if (!value) return null;
        if (simple) {
            if (value.length < 6) {
                return messages.passwordSimple;
            }
        } else {
            if (!patterns.password.test(value)) {
                return messages.password;
            }
        }
        return null;
    },

    passwordMatch: (password, confirmPassword) => {
        if (password !== confirmPassword) {
            return messages.passwordMatch;
        }
        return null;
    },

    name: (value) => {
        if (!value) return null;
        if (value.length < 2) {
            return 'Name must be at least 2 characters';
        }
        if (value.length > 50) {
            return 'Name cannot exceed 50 characters';
        }
        if (!patterns.onlyLetters.test(value)) {
            return 'Name should only contain letters';
        }
        return null;
    },

    pincode: (value) => {
        if (!value) return null;
        if (!patterns.pincode.test(value)) {
            return messages.pincode;
        }
        return null;
    },

    address: (value) => {
        if (!value) return null;
        if (value.length < 1) {
            return 'Address must be at least 10 characters';
        }
        if (value.length > 200) {
            return 'Address cannot exceed 200 characters';
        }
        return null;
    },

    experience: (value) => {
        if (value === '' || value === undefined) return null;
        const num = parseFloat(value);
        if (isNaN(num) || num < 0) {
            return 'Experience must be a positive number';
        }
        if (num > 50) {
            return 'Experience cannot exceed 50 years';
        }
        return null;
    },

    bio: (value) => {
        if (!value) return null;
        if (value.length > 500) {
            return messages.bio;
        }
        return null;
    },

    services: (value) => {
        if (!value || (Array.isArray(value) && value.length === 0)) {
            return messages.services;
        }
        return null;
    },

    numberRange: (value, min, max, fieldName) => {
        if (value === '' || value === undefined) return null;
        const num = parseFloat(value);
        if (isNaN(num)) {
            return `${fieldName} must be a valid number`;
        }
        if (num < min || num > max) {
            return `${fieldName} must be between ${min} and ${max}`;
        }
        return null;
    },

    price: (value, fieldName = 'Price') => {
        if (value === '' || value === undefined) return null;
        const num = parseFloat(value);
        if (isNaN(num)) {
            return `${fieldName} must be a valid number`;
        }
        if (num < 0) {
            return `${fieldName} cannot be negative`;
        }
        if (num > 10000000) {
            return `${fieldName} is too high`;
        }
        return null;
    },

    title: (value, minLen = 3, maxLen = 100) => {
        if (!value) return 'Title is required';
        if (value.length < minLen) {
            return `Title must be at least ${minLen} characters`;
        }
        if (value.length > maxLen) {
            return `Title cannot exceed ${maxLen} characters`;
        }
        return null;
    },

    description: (value, required = false, maxLen = 500) => {
        if (!value && !required) return null;
        if (!value && required) return 'Description is required';
        if (value.length > maxLen) {
            return `Description cannot exceed ${maxLen} characters`;
        }
        return null;
    },

    select: (value, fieldName) => {
        if (!value || value === '') {
            return `Please select a ${fieldName}`;
        }
        return null;
    },

    duration: (value) => {
        if (!value) return null;
        if (value.length > 50) {
            return 'Duration cannot exceed 50 characters';
        }
        return null;
    },

    tags: (value, maxTags = 10) => {
        if (!value) return null;
        const tagList = value.split(',').filter(t => t.trim());
        if (tagList.length > maxTags) {
            return `Cannot have more than ${maxTags} tags`;
        }
        return null;
    },
};

// Real-time validation helper (returns error or null)
export const validateField = (fieldName, value, rules) => {
    for (const rule of rules) {
        const error = rule(value);
        if (error) return error;
    }
    return null;
};

// Form validation helper
export const validateForm = (formData, validationRules) => {
    const errors = {};
    let isValid = true;

    for (const [field, rules] of Object.entries(validationRules)) {
        const value = formData[field];
        for (const rule of rules) {
            const error = typeof rule === 'function' ? rule(value) : null;
            if (error) {
                errors[field] = error;
                isValid = false;
                break;
            }
        }
    }

    return { isValid, errors };
};

// Password strength checker
export const getPasswordStrength = (password) => {
    if (!password) return { score: 0, label: '', color: 'gray' };

    let score = 0;
    const checks = {
        length: password.length >= 8,
        lowercase: /[a-z]/.test(password),
        uppercase: /[A-Z]/.test(password),
        number: /\d/.test(password),
        special: /[@$!%*?&#^()_+=\-[\]{}|\\:;"'<>,.?/~`]/.test(password),
    };

    score = Object.values(checks).filter(Boolean).length;

    const strengthMap = {
        0: { label: 'Very Weak', color: 'red' },
        1: { label: 'Weak', color: 'red' },
        2: { label: 'Fair', color: 'orange' },
        3: { label: 'Good', color: 'yellow' },
        4: { label: 'Strong', color: 'lime' },
        5: { label: 'Very Strong', color: 'green' },
    };

    return { score, ...strengthMap[score], checks };
};

// Format phone number as user types
export const formatPhoneNumber = (value) => {
    const cleaned = value.replace(/\D/g, '').slice(0, 10);
    return cleaned;
};

// Format name (capitalize first letter of each word)
export const formatName = (value) => {
    return value
        .replace(/[^a-zA-Z\s]/g, '')
        .replace(/\s+/g, ' ')
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');
};

export default {
    patterns,
    messages,
    validators,
    validateField,
    validateForm,
    getPasswordStrength,
    formatPhoneNumber,
    formatName,
};
