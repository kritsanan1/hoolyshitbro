import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Loader2, AlertCircle } from 'lucide-react';

const ProtectedRoute = () => {
  const { session, loading, error, clearError } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-cream">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-sage mx-auto mb-4" />
          <p className="text-neutral-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen bg-cream p-4">
        <div className="bg-white rounded-2xl p-8 shadow-soft border border-neutral-100 max-w-md w-full text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-neutral-900 mb-2">Authentication Error</h2>
          <p className="text-neutral-600 mb-6">{error}</p>
          <div className="space-y-3">
            <button
              onClick={clearError}
              className="w-full bg-sage text-white px-4 py-2 rounded-xl font-medium hover:bg-sage/90 transition-colors duration-200"
            >
              Retry
            </button>
            <button
              onClick={() => window.location.href = '/login'}
              className="w-full border border-neutral-200 text-neutral-700 px-4 py-2 rounded-xl font-medium hover:bg-neutral-50 transition-colors duration-200"
            >
              Go to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
