import React from 'react';
import { CreditCard, Calendar, AlertCircle, ExternalLink, Loader2 } from 'lucide-react';
import { useSubscription } from '../hooks/useSubscription.ts';
import { createPortalSession } from '../lib/supabase.ts';
import { SUBSCRIPTION_PLANS } from '../lib/stripe.ts';

const BillingDashboard = () => {
  const { subscription, loading, error, isActive, isPastDue, isCanceled } = useSubscription();
  const [portalLoading, setPortalLoading] = React.useState(false);

  const handleManageBilling = async () => {
    try {
      setPortalLoading(true);
      const { url } = await createPortalSession();
      window.location.href = url;
    } catch (error) {
      console.error('Error creating portal session:', error);
      alert('Failed to open billing portal. Please try again.');
    } finally {
      setPortalLoading(false);
    }
  };

  const getCurrentPlan = () => {
    if (!subscription?.price_id) return null;
    return Object.values(SUBSCRIPTION_PLANS).find(plan => plan.priceId === subscription.price_id);
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getStatusColor = () => {
    if (isActive) return 'text-emerald-600 bg-emerald-50 border-emerald-200';
    if (isPastDue) return 'text-amber-600 bg-amber-50 border-amber-200';
    if (isCanceled) return 'text-red-600 bg-red-50 border-red-200';
    return 'text-neutral-600 bg-neutral-50 border-neutral-200';
  };

  const getStatusText = () => {
    if (isActive) return 'Active';
    if (isPastDue) return 'Past Due';
    if (isCanceled) return 'Canceled';
    return subscription?.status || 'Unknown'; // Changed from subscription_status
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-sage" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-3" />
          <p className="text-red-800">{error}</p>
        </div>
      </div>
    );
  }

  const currentPlan = getCurrentPlan();

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-neutral-900 mb-2">Billing & Subscription</h1>
        <p className="text-neutral-600">Manage your subscription and billing information</p>
      </div>

      {!subscription ? (
        <div className="bg-white rounded-2xl p-8 shadow-soft border border-neutral-100 text-center">
          <CreditCard className="w-12 h-12 text-neutral-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-neutral-900 mb-2">No Active Subscription</h2>
          <p className="text-neutral-600 mb-6">
            You're currently on the free plan. Upgrade to unlock premium features.
          </p>
          <a
            href="/pricing"
            className="bg-sage text-white px-6 py-3 rounded-xl font-medium hover:bg-sage/90 transition-colors duration-200 inline-flex items-center space-x-2"
          >
            <span>View Plans</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Subscription Status */}
          <div className="bg-white rounded-2xl p-6 shadow-soft border border-neutral-100">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-neutral-900">Current Subscription</h2>
              <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor()}`}>
                {getStatusText()}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-medium text-neutral-900 mb-2">Plan Details</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-neutral-600">Plan:</span>
                    <span className="font-medium">{currentPlan?.name || 'Unknown'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-600">Price:</span>
                    <span className="font-medium">{currentPlan?.price || 'N/A'}/month</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-600">Status:</span>
                    <span className="font-medium capitalize">{subscription.status}</span> {/* Changed from subscription_status */}
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-medium text-neutral-900 mb-2">Billing Information</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-neutral-600">Current Period:</span>
                    <span className="font-medium">
                      {formatDate(subscription.current_period_start)} - {formatDate(subscription.current_period_end)}
                    </span>
                  </div>
                  {subscription.payment_method_brand && (
                    <div className="flex justify-between">
                      <span className="text-neutral-600">Payment Method:</span>
                      <span className="font-medium capitalize">
                        {subscription.payment_method_brand} •••• {subscription.payment_method_last4}
                      </span>
                    </div>
                  )}
                  {subscription.cancel_at_period_end && (
                    <div className="flex justify-between">
                      <span className="text-neutral-600">Cancels:</span>
                      <span className="font-medium text-amber-600">
                        {formatDate(subscription.current_period_end)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Billing Actions */}
          <div className="bg-white rounded-2xl p-6 shadow-soft border border-neutral-100">
            <h2 className="text-xl font-semibold text-neutral-900 mb-4">Manage Subscription</h2>
            <p className="text-neutral-600 mb-6">
              Update your payment method, download invoices, or cancel your subscription.
            </p>
            
            <button
              onClick={handleManageBilling}
              disabled={portalLoading}
              className="bg-neutral-900 text-white px-6 py-3 rounded-xl font-medium hover:bg-neutral-800 transition-colors duration-200 flex items-center space-x-2"
            >
              {portalLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Opening...</span>
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4" />
                  <span>Manage Billing</span>
                </>
              )}
            </button>
          </div>

          {/* Alerts */}
          {isPastDue && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-6">
              <div className="flex items-start space-x-3">
                <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-medium text-amber-800 mb-1">Payment Past Due</h3>
                  <p className="text-amber-700 text-sm">
                    Your payment is past due. Please update your payment method to continue using premium features.
                  </p>
                </div>
              </div>
            </div>
          )}

          {subscription.cancel_at_period_end && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-6">
              <div className="flex items-start space-x-3">
                <Calendar className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-medium text-amber-800 mb-1">Subscription Ending</h3>
                  <p className="text-amber-700 text-sm">
                    Your subscription will end on {formatDate(subscription.current_period_end)}. 
                    You can reactivate it anytime before then.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default BillingDashboard;