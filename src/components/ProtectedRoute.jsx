import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Loading spinner component
const LoadingSpinner = () => (
    <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
    </div>
);

// Protected Route - requires authentication
export const ProtectedRoute = ({ children }) => {
    const { isAuthenticated, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return <LoadingSpinner />;
    }

    if (!isAuthenticated) {
        // Redirect to login and save the attempted URL
        return <Navigate to="/loginuser" state={{ from: location }} replace />;
    }

    return children;
};

// Admin Route - requires authentication + admin role
export const AdminRoute = ({ children }) => {
    const { isAuthenticated, isAdmin, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return <LoadingSpinner />;
    }

    if (!isAuthenticated) {
        return <Navigate to="/loginuser" state={{ from: location }} replace />;
    }

    if (!isAdmin) {
        // User is authenticated but not admin
        return <Navigate to="/" replace />;
    }

    return children;
};

// Work Seeker Route - requires authentication + workseeker role
export const WorkSeekerRoute = ({ children }) => {
    const { isAuthenticated, isWorkSeeker, loading, user } = useAuth();
    const location = useLocation();

    console.log('WorkSeekerRoute check:', { isAuthenticated, isWorkSeeker, userRole: user?.role, loading });

    if (loading) {
        return <LoadingSpinner />;
    }

    if (!isAuthenticated) {
        return <Navigate to="/loginuser" state={{ from: location }} replace />;
    }

    if (!isWorkSeeker) {
        // User is authenticated but not a work seeker
        return <Navigate to="/" replace />;
    }

    return children;
};

// Agent Route - requires authentication + agent role
export const AgentRoute = ({ children }) => {
    const { isAuthenticated, isAgent, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return <LoadingSpinner />;
    }

    if (!isAuthenticated) {
        return <Navigate to="/loginuser" state={{ from: location }} replace />;
    }

    if (!isAgent) {
        return <Navigate to="/" replace />;
    }

    return children;
};

// Guest Route - only accessible when NOT logged in (for login/signup pages)
export const GuestRoute = ({ children }) => {
    const { isAuthenticated, isWorkSeeker, isAdmin, isAgent, loading } = useAuth();

    if (loading) {
        return <LoadingSpinner />;
    }

    if (isAuthenticated) {
        // Already logged in, redirect based on role
        if (isAdmin) {
            return <Navigate to="/admin" replace />;
        } else if (isWorkSeeker) {
            return <Navigate to="/workseeker/dashboard" replace />;
        } else if (isAgent) {
            return <Navigate to="/agent/dashboard" replace />;
        }
        return <Navigate to="/" replace />;
    }

    return children;
};

export default ProtectedRoute;
