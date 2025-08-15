import { supabase } from '../../../integrations/supabase/client';

// Create a checkout session by calling a Supabase Edge Function
export const createCheckoutSession = async (priceId: string) => {
  const { data, error } = await supabase.functions.invoke('stripe-checkout', {
    body: { priceId },
  });
  if (error) throw error;
  return data;
};

// Create a portal session by calling a Supabase Edge Function
export const createPortalSession = async () => {
  const { data, error } = await supabase.functions.invoke('stripe-portal');
  if (error) throw error;
  return data;
};