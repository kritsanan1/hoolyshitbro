import { useState, useEffect } from 'react';
import { supabase } from '../../integrations/supabase/client';
import { useAuth } from '../../contexts/AuthContext';
import { AlertCircle, CheckCircle, Info, RefreshCw } from 'lucide-react';

const OAuthDebug = () => {
  const { session, user, profile, loading, error, retryProfileCreation } = useAuth();
  const [debugInfo, setDebugInfo] = useState<any>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Only show in development
    if (import.meta.env.DEV) {
      setIsVisible(true);
    }
  }, []);

  const refreshDebugInfo = async () => {
    const info = {
      environment: {
        isDev: import.meta.env.DEV,
        supabaseUrl: import.meta.env.VITE_SUPABASE_URL,
        hasAnonKey: !!import.meta.env.VITE_SUPABASE_ANON_KEY,
      },
      auth: {
        hasSession: !!session,
        userId: user?.id,
        userEmail: user?.email,
        provider: user?.app_metadata?.provider,
        emailConfirmed: user?.email_confirmed_at,
        lastSignIn: user?.last_sign_in_at,
      },
      profile: {
        hasProfile: !!profile,
        profileId: profile?.id,
        firstName: profile?.first_name,
        lastName: profile?.last_name,
        avatarUrl: profile?.avatar_url,
      },
      errors: {
        authError: error,
        loading: loading,
      }
    };
    setDebugInfo(info);
  };

  useEffect(() => {
    refreshDebugInfo();
  }, [session, user, profile, error, loading]);

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <div className="bg-white border border-neutral-200 rounded-xl shadow-lg p-4 max-w-sm w-80">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-sm text-neutral-900">OAuth Debug</h3>
          <button
            onClick={refreshDebugInfo}
            className="p-1 hover:bg-neutral-100 rounded"
          >
            <RefreshCw className="w-4 h-4 text-neutral-500" />
          </button>
        </div>
        
        <div className="space-y-3 text-xs">
          {/* Environment */}
          <div>
            <div className="font-medium text-neutral-700 mb-1">Environment</div>
            <div className="space-y-1 pl-2">
              <div className="flex items-center space-x-2">
                {debugInfo?.environment?.isDev ? (
                  <CheckCircle className="w-3 h-3 text-green-500" />
                ) : (
                  <AlertCircle className="w-3 h-3 text-orange-500" />
                )}
                <span>Development: {debugInfo?.environment?.isDev ? 'Yes' : 'No'}</span>
              </div>
              <div className="flex items-center space-x-2">
                {debugInfo?.environment?.hasAnonKey ? (
                  <CheckCircle className="w-3 h-3 text-green-500" />
                ) : (
                  <AlertCircle className="w-3 h-3 text-red-500" />
                )}
                <span>Anon Key: {debugInfo?.environment?.hasAnonKey ? 'Set' : 'Missing'}</span>
              </div>
            </div>
          </div>

          {/* Authentication */}
          <div>
            <div className="font-medium text-neutral-700 mb-1">Authentication</div>
            <div className="space-y-1 pl-2">
              <div className="flex items-center space-x-2">
                {debugInfo?.auth?.hasSession ? (
                  <CheckCircle className="w-3 h-3 text-green-500" />
                ) : (
                  <AlertCircle className="w-3 h-3 text-red-500" />
                )}
                <span>Session: {debugInfo?.auth?.hasSession ? 'Active' : 'None'}</span>
              </div>
              {debugInfo?.auth?.userEmail && (
                <div className="flex items-center space-x-2">
                  <Info className="w-3 h-3 text-blue-500" />
                  <span>Email: {debugInfo.auth.userEmail}</span>
                </div>
              )}
              {debugInfo?.auth?.provider && (
                <div className="flex items-center space-x-2">
                  <Info className="w-3 h-3 text-blue-500" />
                  <span>Provider: {debugInfo.auth.provider}</span>
                </div>
              )}
            </div>
          </div>

          {/* Profile */}
          <div>
            <div className="font-medium text-neutral-700 mb-1">Profile</div>
            <div className="space-y-1 pl-2">
              <div className="flex items-center space-x-2">
                {debugInfo?.profile?.hasProfile ? (
                  <CheckCircle className="w-3 h-3 text-green-500" />
                ) : (
                  <AlertCircle className="w-3 h-3 text-orange-500" />
                )}
                <span>Profile: {debugInfo?.profile?.hasProfile ? 'Created' : 'Missing'}</span>
                {!debugInfo?.profile?.hasProfile && session && (
                  <button
                    onClick={retryProfileCreation}
                    disabled={loading}
                    className="text-xs bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600 disabled:opacity-50"
                  >
                    Retry
                  </button>
                )}
              </div>
              {debugInfo?.profile?.firstName && (
                <div className="flex items-center space-x-2">
                  <Info className="w-3 h-3 text-blue-500" />
                  <span>Name: {debugInfo.profile.firstName} {debugInfo.profile.lastName}</span>
                </div>
              )}
            </div>
          </div>

          {/* Errors */}
          {(debugInfo?.errors?.authError || loading) && (
            <div>
              <div className="font-medium text-neutral-700 mb-1">Status</div>
              <div className="space-y-1 pl-2">
                {loading && (
                  <div className="flex items-center space-x-2">
                    <RefreshCw className="w-3 h-3 text-blue-500 animate-spin" />
                    <span>Loading...</span>
                  </div>
                )}
                {debugInfo?.errors?.authError && (
                  <div className="flex items-center space-x-2">
                    <AlertCircle className="w-3 h-3 text-red-500" />
                    <span className="text-red-600">{debugInfo.errors.authError}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="mt-3 pt-3 border-t border-neutral-200">
          <button
            onClick={() => setIsVisible(false)}
            className="text-xs text-neutral-500 hover:text-neutral-700"
          >
            Hide Debug Panel
          </button>
        </div>
      </div>
    </div>
  );
};

export default OAuthDebug;
