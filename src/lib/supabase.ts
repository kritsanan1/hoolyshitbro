import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL!;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Auth helpers
export const getCurrentUser = async () => {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  return user;
};

export const signOut = async () => {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
};

// Subscription helpers
export const getUserSubscription = async () => {
  const user = await getCurrentUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('stripe_user_subscriptions')
    .select('*')
    .eq('customer_id', user.id)
    .single();

  if (error && error.code !== 'PGRST116') throw error;
  return data;
};

export const createCheckoutSession = async (priceId: string) => {
  const user = await getCurrentUser();
  if (!user) throw new Error('User not authenticated');

  const { data, error } = await supabase.functions.invoke('create-checkout-session', {
    body: { priceId, userId: user.id }
  });

  if (error) throw error;
  return data;
};

export const createPortalSession = async () => {
  const user = await getCurrentUser();
  if (!user) throw new Error('User not authenticated');

  const { data, error } = await supabase.functions.invoke('create-portal-session', {
    body: { userId: user.id }
  });

  if (error) throw error;
  return data;
};