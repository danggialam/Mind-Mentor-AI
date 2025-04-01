import React, { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../utils/authStore';
import { UserRole } from '../utils/firebase';

interface Props {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export const ProtectedRoute: React.FC<Props> = ({ 
  children,
  allowedRoles = [] // Empty array means any authenticated user can access
}) => {
  const { user, userProfile, isLoading, initialize } = useAuthStore();
  const location = useLocation();

  useEffect(() => {
    // Make sure auth is initialized
    initialize();
  }, [initialize]);

  // Show loading spinner while auth state is being determined
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  // If not authenticated, redirect to login
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If roles are specified and user doesn't have the required role
  if (allowedRoles.length > 0 && userProfile && !allowedRoles.includes(userProfile.role)) {
    // Redirect to dashboard or unauthorized page
    return <Navigate to="/dashboard" replace />;
  }

  // User is authenticated and has the required role (or no role is required)
  return <>{children}</>;
};

export default ProtectedRoute;
