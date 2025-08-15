import { Auth } from '@supabase/auth-ui-react';
import { ThemeSupa } from '@supabase/auth-ui-shared';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../integrations/supabase/client';
import { PenTool } from 'lucide-react';
import { useEffect } from 'react';

const Login = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        navigate('/');
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center p-4">
      <div className="w-full max-w-md mx-auto">
        <div className="flex items-center justify-center space-x-2 mb-8">
          <div className="w-10 h-10 bg-sage rounded-xl flex items-center justify-center">
            <PenTool className="w-5 h-5 text-white" />
          </div>
          <span className="text-2xl font-semibold text-neutral-800">SocialFlow</span>
        </div>
        <div className="bg-white rounded-2xl p-8 shadow-soft border border-neutral-100">
          <Auth
            supabaseClient={supabase}
            appearance={{
              theme: ThemeSupa,
              variables: {
                default: {
                  colors: {
                    brand: '#7D9A89', // sage
                    brandAccent: '#6c8676',
                  },
                },
              },
            }}
            providers={['google']}
            theme="light"
            redirectTo={`${window.location.origin}/`}
          />
        </div>
      </div>
    </div>
  );
};

export default Login;