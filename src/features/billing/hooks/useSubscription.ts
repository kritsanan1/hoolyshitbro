import { useState, useEffect } from 'react';
import { supabase } from '../../../integrations/supabase/client';
import { useAuth } from '../../../contexts/AuthContext';
import { Subscription } from '../../../types/api';

export const useSubscription = () => {
  const { user, loading: authLoading } = useAuth();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }

    const fetchSubscription = async () => {
      setLoading(true);
      setError(null);

      try {
        const { data, error: queryError } = await supabase
          .from('stripe_user_subscriptions')
          .select('*')
          .single();

        if (queryError) {
          if (queryError.code === 'PGRST116') {
            setSubscription(null);
          } else {
            throw queryError;
          }
        } else {
          setSubscription(data as Subscription);
        }
      } catch (err: any) {
        console.error('Error fetching subscription:', err);
        setError('Could not load subscription details.');
      } finally {
        setLoading(false);
      }
    };

    fetchSubscription();
  }, [user, authLoading]);

  const isActive = subscription?.subscription_status === 'active' || subscription?.subscription_status === 'trialing';
  const isCanceled = subscription?.cancel_at_period_end === true;
  const isPastDue = subscription?.subscription_status === 'past_due';

  return {
    subscription,
    loading,
    error,
    isActive,
    isCanceled,
    isPastDue,
  };
};