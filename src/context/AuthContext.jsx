import { createContext, useContext, useState, useEffect } from 'react';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

const API_BASE = import.meta.env.VITE_SERVER_ROUTE || 'http://localhost:8800/';
const API_URL = `${API_BASE}api/auth`;

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('token') || null);
    const [loading, setLoading] = useState(true);

    // Derived state
    const isAuthenticated = !!token && !!user;
    const isAdmin = user?.role === 'admin';
    const isWorkSeeker = user?.role === 'workseeker';
    const isAgent = user?.role === 'agent';

    // Validate token and fetch user data on mount
    useEffect(() => {
        const initAuth = async () => {
            const storedToken = localStorage.getItem('token');
            const storedUser = localStorage.getItem('user');

            if (storedToken && storedUser) {
                try {
                    // Validate token is still valid by making a test request
                    const response = await fetch(`${API_BASE}api/services`, {
                        headers: {
                            'Authorization': `Bearer ${storedToken}`
                        }
                    });

                    if (response.ok) {
                        setToken(storedToken);
                        setUser(JSON.parse(storedUser));
                    } else {
                        // Token is invalid, clear storage
                        clearAuth();
                    }
                } catch (error) {
                    // If server is down, keep the stored auth for now
                    setToken(storedToken);
                    setUser(JSON.parse(storedUser));
                }
            }
            setLoading(false);
        };

        initAuth();
    }, []);

    // Clear auth data
    const clearAuth = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setToken(null);
        setUser(null);
    };

    // Login function
    const login = async (email, password) => {
        try {
            const response = await fetch(`${API_URL}/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, password }),
            });

            const data = await response.json();

            if (!response.ok) {
                // Handle work seeker pending/rejected status
                if (data.accountType === 'workseeker' && data.status) {
                    return {
                        success: false,
                        error: data.message,
                        accountType: 'workseeker',
                        status: data.status
                    };
                }
                throw new Error(data.message || 'Login failed');
            }

            // Store token and user data
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));

            setToken(data.token);
            setUser(data.user);

            toast.success('Login successful!');
            return { success: true, user: data.user, accountType: data.accountType };
        } catch (error) {
            toast.error(error.message);
            return { success: false, error: error.message };
        }
    };

    // Signup function
    const signup = async (name, email, password) => {
        try {
            const response = await fetch(`${API_URL}/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name, email, password }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Signup failed');
            }

            // Auto-login after signup
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));

            setToken(data.token);
            setUser(data.user);

            toast.success('Account created successfully!');
            return { success: true, user: data.user };
        } catch (error) {
            toast.error(error.message);
            return { success: false, error: error.message };
        }
    };

    // Logout function
    const logout = async () => {
        try {
            if (token) {
                // Call backend logout to blacklist token
                await fetch(`${API_URL}/logout`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    },
                });
            }
        } catch (error) {
            console.error('Logout API error:', error);
        } finally {
            clearAuth();
            toast.success('Logged out successfully');
        }
    };

    // Check if user has specific role
    const hasRole = (role) => {
        return user?.role === role;
    };

    const value = {
        user,
        token,
        loading,
        isAuthenticated,
        isAdmin,
        isWorkSeeker,
        isAgent,
        login,
        signup,
        logout,
        hasRole,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

// Custom hook to use auth context
export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export default AuthContext;
