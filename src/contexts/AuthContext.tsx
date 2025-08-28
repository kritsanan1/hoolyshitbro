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
  clearError: () => void;
  retryProfileCreation: () => Promise<void>;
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
      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();

        if (sessionError) {
          setError('Failed to get session: ' + sessionError.message);
          setLoading(false);
          return;
        }

        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          const { data: userProfile, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();

          if (profileError && profileError.code === 'PGRST116') {
            // Profile doesn't exist, create one
            console.log('Creating new profile for user:', session.user.id);
            const { data: newProfile, error: insertError } = await supabase
              .from('profiles')
              .insert({
                id: session.user.id,
                first_name: session.user.user_metadata?.first_name || '',
                last_name: session.user.user_metadata?.last_name || '',
                avatar_url: session.user.user_metadata?.avatar_url || null
              })
              .select()
              .single();

            if (insertError) {
              console.error('Failed to create profile:', insertError);
              setError('Failed to create user profile. Please try refreshing the page.');
              setProfile(null);
            } else {
              console.log('Profile created successfully:', newProfile);
              setProfile(newProfile);
            }
          } else if (profileError) {
            // Other database errors
            console.error('Profile fetch error:', profileError);
            setError('Failed to load user profile: ' + profileError.message);
            setProfile(null);
          } else {
            // Profile found successfully
            setProfile(userProfile);
          }
        }
        setError(null);
      } catch (err) {
        setError('Authentication service unavailable');
        console.error('Auth initialization error:', err);
      } finally {
        setLoading(false);
      }
    };

    getSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      try {
        console.log('Auth state change:', event);
        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          const { data: userProfile, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();

          if (profileError && profileError.code === 'PGRST116') {
            // Profile doesn't exist, create one
            console.log('Creating new profile during auth change for user:', session.user.id);
            const { data: newProfile, error: insertError } = await supabase
              .from('profiles')
              .insert({
                id: session.user.id,
                first_name: session.user.user_metadata?.first_name || '',
                last_name: session.user.user_metadata?.last_name || '',
                avatar_url: session.user.user_metadata?.avatar_url || null
              })
              .select()
              .single();

            if (insertError) {
              console.error('Failed to create profile during auth change:', insertError);
              setError('Failed to create user profile. Please try refreshing the page.');
              setProfile(null);
            } else {
              console.log('Profile created successfully during auth change:', newProfile);
              setProfile(newProfile);
            }
          } else if (profileError) {
            // Other database errors
            console.error('Profile fetch error during auth change:', profileError);
            setError('Failed to load user profile: ' + profileError.message);
            setProfile(null);
          } else {
            // Profile found successfully
            setProfile(userProfile);
          }
        } else {
          setProfile(null);
        }

        setError(null);
      } catch (err) {
        console.error('Auth state change error:', err);
        setError('Authentication error occurred');
      } finally {
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        setError('Failed to sign out: ' + error.message);
        return;
      }
      setSession(null);
      setUser(null);
      setProfile(null);
      setError(null);
    } catch (err) {
      console.error('Sign out error:', err);
      setError('Sign out failed');
    }
  };

  const clearError = () => {
    setError(null);
  };

  const retryProfileCreation = async () => {
    if (!session?.user) {
      setError('No active session found');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      console.log('Retrying profile creation for user:', session.user.id);
      const { data: newProfile, error: insertError } = await supabase
        .from('profiles')
        .insert({
          id: session.user.id,
          first_name: session.user.user_metadata?.first_name || '',
          last_name: session.user.user_metadata?.last_name || '',
          avatar_url: session.user.user_metadata?.avatar_url || null
        })
        .select()
        .single();

      if (insertError) {
        console.error('Failed to retry profile creation:', insertError);
        setError('Failed to create user profile: ' + insertError.message);
        setProfile(null);
      } else {
        console.log('Profile creation retry successful:', newProfile);
        setProfile(newProfile);
        setError(null);
      }
    } catch (err) {
      console.error('Retry profile creation error:', err);
      setError('Profile creation failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const value = {
    session,
    user,
    profile,
    loading,
    error,
    signOut,
    clearError,
    retryProfileCreation,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
