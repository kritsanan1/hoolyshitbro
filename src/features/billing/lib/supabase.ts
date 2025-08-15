import { supabase } from '../../../integrations/supabase/client';

export const createCheckoutSession = async (priceId: string) => {
  const { data, error } = await supabase.functions.invoke('create-checkout-session', {
    body: { priceId },
  });
  if (error) throw error;
  return data;
};

export const createPortalSession = async () => {
  const { data, error } = await supabase.functions.invoke('create-portal-session');
  if (error) throw error;
  return data;
};