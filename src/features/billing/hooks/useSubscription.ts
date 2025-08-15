import { useApi } from '../../../hooks/useApi';
import { Subscription } from '../../../types/api';

export const useSubscription = () => {
  // In a real app, this might fetch a single user subscription record.
  // For now, we fetch the first one from the view for demonstration.
  const { data, loading, error } = useApi<Subscription[]>('stripe_user_subscriptions');

  const subscription = data?.[0] || null;

  const isActive = subscription?.subscription_status === 'active' || subscription?.subscription_status === 'trialing';
  const isPastDue = subscription?.subscription_status === 'past_due';
  const isCanceled = subscription?.subscription_status === 'canceled' || !!subscription?.cancel_at_period_end;

  return {
    subscription,
    loading,
    error,
    isActive,
    isPastDue,
    isCanceled,
  };
};