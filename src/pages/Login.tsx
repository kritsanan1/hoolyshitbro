import { Auth } from '@supabase/auth-ui-react';
import { ThemeSupa } from '@supabase/auth-ui-shared';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../integrations/supabase/client';
import { PenTool, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import { useEffect, useState } from 'react';

const Login = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState(false);

  useEffect(() => {
    // Check initial session
    const checkSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) {
          setAuthError('Failed to check authentication status');
        } else if (session) {
          setAuthSuccess(true);
          setTimeout(() => navigate('/'), 1500);
        }
      } catch (error) {
        setAuthError('Authentication service unavailable');
      } finally {
        setIsLoading(false);
      }
    };

    checkSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('Auth state changed:', event, session?.user?.email);
      
      if (event === 'SIGNED_IN' && session) {
        setAuthSuccess(true);
        setAuthError(null);
        setTimeout(() => navigate('/'), 1500);
      } else if (event === 'SIGNED_OUT') {
        setAuthSuccess(false);
        setAuthError(null);
      } else if (event === 'TOKEN_REFRESHED') {
        console.log('Token refreshed successfully');
      } else if (event === 'USER_UPDATED') {
        console.log('User updated');
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  // Show loading state while checking initial session
  if (isLoading) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center p-4">
        <div className="w-full max-w-md mx-auto text-center">
          <div className="flex items-center justify-center space-x-2 mb-8">
            <div className="w-10 h-10 bg-sage rounded-xl flex items-center justify-center">
              <PenTool className="w-5 h-5 text-white" />
            </div>
            <span className="text-2xl font-semibold text-neutral-800">SocialFlow</span>
          </div>
          <div className="bg-white rounded-2xl p-8 shadow-soft border border-neutral-100">
            <div className="flex items-center justify-center space-x-3">
              <Loader2 className="w-5 h-5 animate-spin text-sage" />
              <span className="text-neutral-600">Checking authentication...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show success state when user is authenticated
  if (authSuccess) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center p-4">
        <div className="w-full max-w-md mx-auto text-center">
          <div className="flex items-center justify-center space-x-2 mb-8">
            <div className="w-10 h-10 bg-sage rounded-xl flex items-center justify-center">
              <PenTool className="w-5 h-5 text-white" />
            </div>
            <span className="text-2xl font-semibold text-neutral-800">SocialFlow</span>
          </div>
          <div className="bg-white rounded-2xl p-8 shadow-soft border border-neutral-100">
            <div className="flex items-center justify-center space-x-3 text-green-600">
              <CheckCircle className="w-6 h-6" />
              <span className="font-medium">Successfully authenticated!</span>
            </div>
            <p className="text-neutral-600 mt-2">Redirecting to dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center p-4">
      <div className="w-full max-w-md mx-auto">
        {/* Header */}
        <div className="flex items-center justify-center space-x-2 mb-8">
          <div className="w-10 h-10 bg-sage rounded-xl flex items-center justify-center shadow-soft">
            <PenTool className="w-5 h-5 text-white" />
          </div>
          <span className="text-2xl font-semibold text-neutral-800">SocialFlow</span>
        </div>

        {/* Welcome Message */}
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-neutral-900 mb-2">Welcome Back</h1>
          <p className="text-neutral-600">Sign in to manage your social media presence</p>
        </div>

        {/* Auth Error */}
        {authError && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center space-x-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
            <div>
              <p className="text-red-800 font-medium">Authentication Error</p>
              <p className="text-red-700 text-sm">{authError}</p>
            </div>
          </div>
        )}

        {/* Auth Component */}
        <div className="bg-white rounded-2xl p-8 shadow-soft border border-neutral-100">
          <Auth
            supabaseClient={supabase}
            appearance={{
              theme: ThemeSupa,
              variables: {
                default: {
                  colors: {
                    brand: '#497552', // sage
                    brandAccent: '#3d614a',
                    brandButtonText: 'white',
                    defaultButtonBackground: '#faf9f7',
                    defaultButtonBackgroundHover: '#f3f2f0',
                    inputBackground: '#faf9f7',
                    inputBorder: '#e5e5e5',
                    inputBorderHover: '#497552',
                    inputBorderFocus: '#497552',
                  },
                  space: {
                    buttonPadding: '12px 16px',
                    inputPadding: '12px 16px',
                  },
                  borderWidths: {
                    buttonBorderWidth: '1px',
                    inputBorderWidth: '1px',
                  },
                  radii: {
                    borderRadiusButton: '8px',
                    buttonBorderRadius: '8px',
                    inputBorderRadius: '8px',
                  },
                },
              },
              className: {
                container: 'space-y-4',
                button: 'transition-all duration-200 hover:shadow-sm font-medium',
                input: 'transition-all duration-200',
                label: 'font-medium text-neutral-700',
              },
            }}
            providers={['google']}
            theme="light"
            view="sign_in"
            showLinks={true}
            redirectTo={`${window.location.origin}/`}
            onlyThirdPartyProviders={false}
            magicLink={true}
            localization={{
              variables: {
                sign_in: {
                  email_label: 'Email address',
                  password_label: 'Password',
                  button_label: 'Sign in',
                  loading_button_label: 'Signing in...',
                  social_provider_text: 'Sign in with {{provider}}',
                  link_text: "Don't have an account? Sign up",
                  email_input_placeholder: 'Your email address',
                  password_input_placeholder: 'Your password',
                },
                sign_up: {
                  email_label: 'Email address',
                  password_label: 'Password',
                  button_label: 'Sign up',
                  loading_button_label: 'Signing up...',
                  social_provider_text: 'Sign up with {{provider}}',
                  link_text: 'Already have an account? Sign in',
                  confirmation_text: 'Check your email for the confirmation link',
                },
              },
            }}
          />
        </div>

        {/* Footer */}
        <div className="text-center mt-6">
          <p className="text-xs text-neutral-500">
            By signing in, you agree to our Terms of Service and Privacy Policy
          </p>
        </div>
      </div>
    </div>
  );
};

// Add custom CSS for better Auth UI styling
const style = document.createElement('style');
style.textContent = `
  .supabase-auth-ui_ui {
    font-family: inherit;
  }
  .supabase-auth-ui_ui button {
    transition: all 0.2s ease;
  }
  .supabase-auth-ui_ui button:hover {
    transform: translateY(-1px);
  }
  .supabase-auth-ui_ui input:focus {
    outline: none;
    ring: 2px;
    ring-color: #497552;
    ring-opacity: 0.2;
  }
`;
if (!document.head.querySelector('[data-auth-styles]')) {
  style.setAttribute('data-auth-styles', 'true');
  document.head.appendChild(style);
}

export default Login;
