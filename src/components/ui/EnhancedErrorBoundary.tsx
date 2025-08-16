import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home, Bug, Copy, Check } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: (error: Error, errorInfo: ErrorInfo, reset: () => void) => ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  isolate?: boolean; // Whether to isolate errors to this boundary
  level?: 'page' | 'section' | 'component';
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  errorId: string | null;
  retryCount: number;
  copied: boolean;
}

export class EnhancedErrorBoundary extends Component<Props, State> {
  private retryTimeoutId: NodeJS.Timeout | null = null;

  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: null,
      retryCount: 0,
      copied: false
    };
  }

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return {
      hasError: true,
      error,
      errorId: `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ errorInfo });

    // Log error details
    console.error('Error caught by boundary:', error);
    console.error('Error info:', errorInfo);
    console.error('Component stack:', errorInfo.componentStack);
    
    // Report to external service (e.g., Sentry, LogRocket)
    this.reportError(error, errorInfo);
    
    // Call custom error handler
    this.props.onError?.(error, errorInfo);
  }

  private reportError = (error: Error, errorInfo: ErrorInfo) => {
    // Send error to monitoring service
    const errorReport = {
      message: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
      timestamp: new Date().toISOString(),
      url: window.location.href,
      userAgent: navigator.userAgent,
      errorId: this.state.errorId,
      level: this.props.level || 'component'
    };

    // Example: Send to external logging service
    // In a real app, you'd send this to Sentry, LogRocket, etc.
    console.warn('Error report:', errorReport);
    
    // Store in local storage for debugging
    try {
      const existingErrors = JSON.parse(localStorage.getItem('app_errors') || '[]');
      existingErrors.push(errorReport);
      // Keep only last 10 errors
      const recentErrors = existingErrors.slice(-10);
      localStorage.setItem('app_errors', JSON.stringify(recentErrors));
    } catch (e) {
      console.warn('Failed to store error in localStorage:', e);
    }
  };

  private handleReset = () => {
    this.setState(prevState => ({
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: null,
      retryCount: prevState.retryCount + 1,
      copied: false
    }));
  };

  private handleReload = () => {
    window.location.reload();
  };

  private handleGoHome = () => {
    window.location.href = '/';
  };

  private copyErrorDetails = async () => {
    const errorDetails = {
      error: this.state.error?.message,
      stack: this.state.error?.stack,
      componentStack: this.state.errorInfo?.componentStack,
      errorId: this.state.errorId,
      timestamp: new Date().toISOString()
    };

    try {
      await navigator.clipboard.writeText(JSON.stringify(errorDetails, null, 2));
      this.setState({ copied: true });
      
      // Reset copied state after 2 seconds
      setTimeout(() => {
        this.setState({ copied: false });
      }, 2000);
    } catch (err) {
      console.error('Failed to copy error details:', err);
    }
  };

  private renderErrorDetails = () => {
    const { error, errorInfo, errorId } = this.state;
    
    return (
      <details className="mt-4 text-left">
        <summary className="cursor-pointer text-sm font-medium text-neutral-700 hover:text-neutral-900">
          Technical Details
        </summary>
        <div className="mt-2 p-4 bg-neutral-50 rounded-lg text-xs font-mono overflow-auto max-h-40">
          <div className="mb-2">
            <strong>Error ID:</strong> {errorId}
          </div>
          <div className="mb-2">
            <strong>Message:</strong> {error?.message}
          </div>
          {error?.stack && (
            <div className="mb-2">
              <strong>Stack Trace:</strong>
              <pre className="mt-1 whitespace-pre-wrap">{error.stack}</pre>
            </div>
          )}
          {errorInfo?.componentStack && (
            <div>
              <strong>Component Stack:</strong>
              <pre className="mt-1 whitespace-pre-wrap">{errorInfo.componentStack}</pre>
            </div>
          )}
        </div>
        <button
          onClick={this.copyErrorDetails}
          className="mt-2 inline-flex items-center space-x-1 text-xs text-neutral-600 hover:text-neutral-800"
        >
          {this.state.copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          <span>{this.state.copied ? 'Copied!' : 'Copy Details'}</span>
        </button>
      </details>
    );
  };

  private renderFallbackUI = () => {
    const { level = 'component', isolate = false } = this.props;
    const { retryCount } = this.state;

    // Different UIs based on error level
    switch (level) {
      case 'page':
        return (
          <div className="min-h-screen bg-cream flex items-center justify-center p-4">
            <div className="bg-white p-8 rounded-2xl shadow-medium border border-red-200 max-w-md w-full text-center">
              <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
              <h1 className="text-2xl font-bold text-neutral-900 mb-2">
                Page Error
              </h1>
              <p className="text-neutral-600 mb-6">
                This page encountered an error and couldn't load properly.
              </p>
              <div className="space-y-3">
                <button
                  onClick={this.handleReset}
                  className="w-full bg-sage text-white px-6 py-3 rounded-xl font-medium hover:bg-sage/90 transition-colors duration-200 flex items-center justify-center space-x-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Try Again {retryCount > 0 && `(${retryCount})`}</span>
                </button>
                <button
                  onClick={this.handleGoHome}
                  className="w-full bg-neutral-100 text-neutral-700 px-6 py-3 rounded-xl font-medium hover:bg-neutral-200 transition-colors duration-200 flex items-center justify-center space-x-2"
                >
                  <Home className="w-4 h-4" />
                  <span>Go Home</span>
                </button>
                <button
                  onClick={this.handleReload}
                  className="w-full text-neutral-500 px-6 py-2 text-sm hover:text-neutral-700 transition-colors duration-200"
                >
                  Reload Page
                </button>
              </div>
              {this.renderErrorDetails()}
            </div>
          </div>
        );

      case 'section':
        return (
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 m-4">
            <div className="flex items-start space-x-3">
              <AlertTriangle className="w-6 h-6 text-red-500 mt-1 flex-shrink-0" />
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-red-800 mb-2">
                  Section Error
                </h3>
                <p className="text-red-700 mb-4">
                  This section encountered an error and couldn't load.
                </p>
                <div className="flex space-x-3">
                  <button
                    onClick={this.handleReset}
                    className="bg-red-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-red-700 transition-colors duration-200 flex items-center space-x-2"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Retry</span>
                  </button>
                  {!isolate && (
                    <button
                      onClick={this.handleReload}
                      className="bg-neutral-100 text-neutral-700 px-4 py-2 rounded-lg font-medium hover:bg-neutral-200 transition-colors duration-200"
                    >
                      Reload Page
                    </button>
                  )}
                </div>
                {this.renderErrorDetails()}
              </div>
            </div>
          </div>
        );

      default: // component level
        return (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 m-2">
            <div className="flex items-center space-x-2">
              <Bug className="w-4 h-4 text-red-500" />
              <span className="text-sm font-medium text-red-800">Component Error</span>
              <button
                onClick={this.handleReset}
                className="ml-auto text-xs text-red-600 hover:text-red-800 flex items-center space-x-1"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Retry</span>
              </button>
            </div>
          </div>
        );
    }
  };

  public render() {
    if (this.state.hasError) {
      // Use custom fallback if provided
      if (this.props.fallback && this.state.error && this.state.errorInfo) {
        return this.props.fallback(this.state.error, this.state.errorInfo, this.handleReset);
      }

      return this.renderFallbackUI();
    }

    return this.props.children;
  }
}

// Higher-order component for easy wrapping
export function withErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  errorBoundaryProps?: Omit<Props, 'children'>
) {
  const WrappedComponent = (props: P) => (
    <EnhancedErrorBoundary {...errorBoundaryProps}>
      <Component {...props} />
    </EnhancedErrorBoundary>
  );

  WrappedComponent.displayName = `withErrorBoundary(${Component.displayName || Component.name})`;
  
  return WrappedComponent;
}

// Hook for programmatic error reporting
export function useErrorHandler() {
  const reportError = (error: Error, context?: string) => {
    console.error(`Error in ${context || 'unknown context'}:`, error);
    
    // You could integrate with external error reporting here
    // Example: Sentry.captureException(error, { extra: { context } });
  };

  return { reportError };
}
