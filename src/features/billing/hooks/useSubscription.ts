import { useState, useEffect } from 'react';
import { supabase } from '../../../integrations/supabase/client';
import { Subscription } from '../../../types/api';
import { useAuth } from '../../../contexts/AuthContext';

export const useSubscription = () => {
  const { user } = useAuth();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const fetchSubscription = async () => {
      setLoading(true);
      setError(null);

      try {
        const { data, error: fetchError } = await supabase
          .from('stripe_user_subscriptions')
          .select('*')
          .single();

        if (fetchError) {
          if (fetchError.code === 'PGRST116') {
            // This means no subscription was found, which is not an error.
            setSubscription(null);
          } else {
            throw fetchError;
          }
        } else {
          setSubscription(data as Subscription);
        }
      } catch (e: any) {
        setError('Failed to load subscription details.');
        console.error('Error fetching subscription:', e);
      } finally {
        setLoading(false);
      }
    };

    fetchSubscription();
  }, [user]);

  const isActive = subscription?.subscription_status === 'active' || subscription?.subscription_status === 'trialing';
  const isPastDue = subscription?.subscription_status === 'past_due';
  const isCanceled = subscription?.subscription_status === 'canceled' || subscription?.cancel_at_period_end;

  return {
    subscription,
    loading,
    error,
    isActive,
    isPastDue,
    isCanceled,
  };
};