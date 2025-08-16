import { createContext, useState, useEffect, useContext, ReactNode } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../integrations/supabase/client';
import { Profile } from '../types/api';

type AuthContextType = {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  error: string | null;
  signOut: () => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const getSession = async () => {
      // Set a timeout to prevent infinite loading
      const timeoutId = setTimeout(() => {
        console.warn('Auth initialization timeout - proceeding without authentication');
        setLoading(false);
        setError(null);
      }, 10000); // 10 second timeout

      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        clearTimeout(timeoutId);

        if (sessionError) {
          console.error('Session error:', sessionError);
          setError(sessionError.message);
          setLoading(false);
          return;
        }

        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          try {
            // Add timeout for profile fetch
            const profileTimeout = setTimeout(() => {
              console.warn('Profile fetch timeout - continuing without profile');
              setProfile(null);
              setLoading(false);
            }, 5000);

            const { data: userProfile, error: profileError } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', session.user.id)
              .single();

            clearTimeout(profileTimeout);

            if (profileError && profileError.code !== 'PGRST116') {
              console.error('Profile error:', profileError);
              // Don't fail completely if profile doesn't exist
            }
            setProfile(userProfile || null);
          } catch (profileErr) {
            console.error('Profile fetch error:', profileErr);
            // Continue without profile
          }
        }
        setLoading(false);
      } catch (err) {
        clearTimeout(timeoutId);
        console.error('Auth initialization error:', err);
        setError(err instanceof Error ? err.message : 'Authentication failed');
        setLoading(false);
      }
    };

    getSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      try {
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          try {
            const { data: userProfile, error: profileError } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', session.user.id)
              .single();
            
            if (profileError && profileError.code !== 'PGRST116') {
              console.error('Profile error:', profileError);
            }
            setProfile(userProfile || null);
          } catch (profileErr) {
            console.error('Profile fetch error:', profileErr);
            setProfile(null);
          }
        } else {
          setProfile(null);
        }
        setLoading(false);
        setError(null);
      } catch (err) {
        console.error('Auth state change error:', err);
        setError(err instanceof Error ? err.message : 'Authentication state change failed');
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    try {
      await supabase.auth.signOut();
      setSession(null);
      setUser(null);
      setProfile(null);
      setError(null);
    } catch (err) {
      console.error('Sign out error:', err);
      setError(err instanceof Error ? err.message : 'Sign out failed');
    }
  };

  const value = {
    session,
    user,
    profile,
    loading,
    error,
    signOut,
  };

  // Show error state if there's a critical error
  if (error && !loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-cream">
        <div className="bg-white p-8 rounded-2xl shadow-medium border border-red-200 max-w-md text-center">
          <h2 className="text-xl font-semibold text-red-600 mb-2">Authentication Error</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button 
            onClick={() => window.location.reload()} 
            className="bg-sage text-white px-4 py-2 rounded-lg hover:bg-sage/90"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
