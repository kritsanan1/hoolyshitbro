import { useState, useEffect } from 'react';
import { supabase } from '../../../integrations/supabase/client';
import { useAuth } from '../../../contexts/AuthContext';
import { Subscription } from '../../../types/api';

interface UseSubscriptionResult {
  subscription: Subscription | null;
  loading: boolean;
  error: string | null;
  isActive: boolean;
  isPastDue: boolean;
  isCanceled: boolean;
  refreshSubscription: () => Promise<void>;
}

export const useSubscription = (): UseSubscriptionResult => {
  const { user, loading: userLoading } = useAuth();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSubscription = async () => {
    if (userLoading) return; // Wait for user to load
    if (!user) {
      setSubscription(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const { data, error: fetchError } = await supabase
        .from('stripe_subscriptions')
        .select('*')
        .eq('customer_id', user.id) // Assuming customer_id in stripe_subscriptions is user.id
        .single();

      if (fetchError && fetchError.code !== 'PGRST116') { // PGRST116 means no rows found
        throw fetchError;
      }

      setSubscription(data || null);
    } catch (err: any) {
      console.error('Error fetching subscription:', err);
      setError('Failed to load subscription details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscription();
  }, [user, userLoading]); // Re-fetch when user changes or userLoading state changes

  const isActive = subscription?.status === 'active' || subscription?.status === 'trialing';
  const isCanceled = subscription?.cancel_at_period_end === true;
  const isPastDue = subscription?.status === 'past_due';

  return {
    subscription,
    loading,
    error,
    isActive,
    isPastDue,
    isCanceled,
    refreshSubscription: fetchSubscription,
  };
};