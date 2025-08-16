import React from 'react';
import { Loader2, AlertCircle, RefreshCw, Wifi, WifiOff } from 'lucide-react';

// Basic loading spinner
export const LoadingSpinner: React.FC<{
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}> = ({ size = 'md', className = '' }) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8'
  };

  return (
    <Loader2 
      className={`animate-spin text-sage ${sizeClasses[size]} ${className}`}
      aria-label="Loading..."
    />
  );
};

// Skeleton loading components
export const SkeletonText: React.FC<{
  lines?: number;
  className?: string;
}> = ({ lines = 1, className = '' }) => (
  <div className={`space-y-2 ${className}`} role="status" aria-label="Loading content">
    {Array.from({ length: lines }).map((_, i) => (
      <div
        key={i}
        className={`h-4 bg-gray-200 rounded animate-pulse ${
          i === lines - 1 ? 'w-3/4' : 'w-full'
        }`}
      />
    ))}
  </div>
);

export const SkeletonCard: React.FC<{
  className?: string;
  showAvatar?: boolean;
}> = ({ className = '', showAvatar = false }) => (
  <div 
    className={`bg-white p-6 rounded-2xl shadow-soft border border-neutral-100 ${className}`}
    role="status" 
    aria-label="Loading card"
  >
    {showAvatar && (
      <div className="flex items-center space-x-3 mb-4">
        <div className="w-10 h-10 bg-gray-200 rounded-full animate-pulse" />
        <div className="space-y-2 flex-1">
          <div className="h-4 bg-gray-200 rounded w-1/4 animate-pulse" />
          <div className="h-3 bg-gray-200 rounded w-1/3 animate-pulse" />
        </div>
      </div>
    )}
    <SkeletonText lines={3} />
  </div>
);

export const SkeletonTable: React.FC<{
  rows?: number;
  columns?: number;
  className?: string;
}> = ({ rows = 5, columns = 4, className = '' }) => (
  <div className={`bg-white rounded-2xl overflow-hidden ${className}`} role="status" aria-label="Loading table">
    {/* Header */}
    <div className="bg-gray-50 px-6 py-4 border-b border-gray-100">
      <div className="flex space-x-4">
        {Array.from({ length: columns }).map((_, i) => (
          <div key={i} className="h-4 bg-gray-200 rounded animate-pulse flex-1" />
        ))}
      </div>
    </div>
    {/* Rows */}
    <div className="divide-y divide-gray-100">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="px-6 py-4">
          <div className="flex space-x-4">
            {Array.from({ length: columns }).map((_, j) => (
              <div key={j} className="h-4 bg-gray-200 rounded animate-pulse flex-1" />
            ))}
          </div>
        </div>
      ))}
    </div>
  </div>
);

// Full page loading
export const PageLoading: React.FC<{
  message?: string;
}> = ({ message = 'Loading...' }) => (
  <div 
    className="flex flex-col items-center justify-center min-h-screen bg-cream"
    role="status"
    aria-live="polite"
  >
    <div className="bg-white p-8 rounded-2xl shadow-medium border border-neutral-100 text-center">
      <LoadingSpinner size="lg" className="mx-auto mb-4" />
      <h2 className="text-lg font-semibold text-neutral-800 mb-2">
        {message}
      </h2>
      <p className="text-neutral-600">
        Please wait while we load your content
      </p>
    </div>
  </div>
);

// Inline loading with text
export const InlineLoading: React.FC<{
  message?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}> = ({ message = 'Loading...', size = 'md', className = '' }) => (
  <div className={`flex items-center space-x-2 ${className}`} role="status" aria-live="polite">
    <LoadingSpinner size={size} />
    <span className="text-neutral-600">{message}</span>
  </div>
);

// Button loading state
export const ButtonLoading: React.FC<{
  children: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  className?: string;
  onClick?: () => void;
  type?: 'button' | 'submit';
}> = ({ 
  children, 
  loading = false, 
  disabled = false, 
  className = '',
  onClick,
  type = 'button'
}) => (
  <button
    type={type}
    onClick={onClick}
    disabled={disabled || loading}
    className={`
      relative inline-flex items-center justify-center space-x-2 px-4 py-2 
      bg-sage text-white rounded-xl font-medium transition-all duration-200
      hover:bg-sage/90 disabled:opacity-50 disabled:cursor-not-allowed
      focus:outline-none focus:ring-2 focus:ring-sage/20 focus:ring-offset-2
      ${className}
    `}
    aria-busy={loading}
  >
    {loading && (
      <LoadingSpinner size="sm" className="absolute" />
    )}
    <span className={loading ? 'opacity-0' : 'opacity-100'}>
      {children}
    </span>
  </button>
);

// Error states
export const ErrorMessage: React.FC<{
  title?: string;
  message: string;
  onRetry?: () => void;
  retryText?: string;
  className?: string;
}> = ({ 
  title = 'Something went wrong',
  message, 
  onRetry,
  retryText = 'Try again',
  className = ''
}) => (
  <div 
    className={`bg-red-50 border border-red-200 rounded-xl p-4 ${className}`}
    role="alert"
    aria-live="assertive"
  >
    <div className="flex items-start space-x-3">
      <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
      <div className="flex-1">
        <h3 className="text-sm font-semibold text-red-800">{title}</h3>
        <p className="text-sm text-red-700 mt-1">{message}</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="mt-3 inline-flex items-center space-x-1 text-sm text-red-700 hover:text-red-800 font-medium"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{retryText}</span>
          </button>
        )}
      </div>
    </div>
  </div>
);

// Network status indicator
export const NetworkStatus: React.FC<{
  isOnline?: boolean;
  className?: string;
}> = ({ isOnline = navigator.onLine, className = '' }) => (
  <div 
    className={`flex items-center space-x-2 text-sm ${
      isOnline ? 'text-green-600' : 'text-red-600'
    } ${className}`}
    role="status"
    aria-live="polite"
  >
    {isOnline ? (
      <Wifi className="w-4 h-4" />
    ) : (
      <WifiOff className="w-4 h-4" />
    )}
    <span>{isOnline ? 'Online' : 'Offline'}</span>
  </div>
);

// Empty state component
export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}> = ({ icon, title, description, action, className = '' }) => (
  <div className={`text-center py-12 ${className}`}>
    {icon && (
      <div className="w-12 h-12 mx-auto mb-4 text-neutral-400">
        {icon}
      </div>
    )}
    <h3 className="text-lg font-semibold text-neutral-800 mb-2">{title}</h3>
    {description && (
      <p className="text-neutral-600 mb-6 max-w-sm mx-auto">{description}</p>
    )}
    {action && (
      <button
        onClick={action.onClick}
        className="bg-sage text-white px-6 py-2 rounded-xl font-medium hover:bg-sage/90 transition-colors"
      >
        {action.label}
      </button>
    )}
  </div>
);

// Data fetching wrapper
export const DataWrapper: React.FC<{
  loading: boolean;
  error: any;
  data: any;
  onRetry?: () => void;
  loadingComponent?: React.ReactNode;
  errorComponent?: React.ReactNode;
  emptyComponent?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}> = ({
  loading,
  error,
  data,
  onRetry,
  loadingComponent,
  errorComponent,
  emptyComponent,
  children,
  className = ''
}) => {
  if (loading) {
    return (
      <div className={className}>
        {loadingComponent || <InlineLoading message="Loading data..." />}
      </div>
    );
  }

  if (error) {
    return (
      <div className={className}>
        {errorComponent || (
          <ErrorMessage 
            message={error.message || 'Failed to load data'} 
            onRetry={onRetry}
          />
        )}
      </div>
    );
  }

  if (!data || (Array.isArray(data) && data.length === 0)) {
    return (
      <div className={className}>
        {emptyComponent || (
          <EmptyState 
            title="No data available" 
            description="There's nothing to show here yet."
          />
        )}
      </div>
    );
  }

  return <div className={className}>{children}</div>;
};
