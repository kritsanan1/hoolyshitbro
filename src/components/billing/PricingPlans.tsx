import React, { useState } from 'react';
import { Check, Loader2, Crown, Zap, Building } from 'lucide-react';
import { SUBSCRIPTION_PLANS } from '../../lib/stripe';
import { createCheckoutSession } from '../../lib/supabase';
import { useSubscription } from '../../hooks/useSubscription';

const PricingPlans = () => {
  const [loading, setLoading] = useState<string | null>(null);
  const { subscription, isActive } = useSubscription();

  const handleSubscribe = async (priceId: string, planName: string) => {
    try {
      setLoading(planName);
      const { url } = await createCheckoutSession(priceId);
      window.location.href = url;
    } catch (error) {
      console.error('Error creating checkout session:', error);
      alert('Failed to start checkout process. Please try again.');
    } finally {
      setLoading(null);
    }
  };

  const getPlanIcon = (planKey: string) => {
    switch (planKey) {
      case 'STARTER':
        return <Zap className="w-6 h-6" />;
      case 'PROFESSIONAL':
        return <Crown className="w-6 h-6" />;
      case 'ENTERPRISE':
        return <Building className="w-6 h-6" />;
      default:
        return <Zap className="w-6 h-6" />;
    }
  };

  const getPlanColor = (planKey: string) => {
    switch (planKey) {
      case 'STARTER':
        return 'border-warm-blue bg-warm-blue';
      case 'PROFESSIONAL':
        return 'border-sage bg-sage';
      case 'ENTERPRISE':
        return 'border-dusty-purple bg-dusty-purple';
      default:
        return 'border-neutral-500 bg-neutral-500';
    }
  };

  const isCurrentPlan = (priceId: string) => {
    return subscription?.price_id === priceId && isActive;
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-neutral-900 mb-4">
          Choose Your Plan
        </h1>
        <p className="text-xl text-neutral-600 max-w-2xl mx-auto">
          Scale your social media management with plans designed for every stage of growth
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {Object.entries(SUBSCRIPTION_PLANS).map(([planKey, plan]) => {
          const isPopular = planKey === 'PROFESSIONAL';
          const isCurrent = isCurrentPlan(plan.priceId);
          const isLoadingPlan = loading === plan.name;

          return (
            <div
              key={planKey}
              className={`relative bg-white rounded-2xl shadow-soft border-2 transition-all duration-300 hover:shadow-medium ${
                isPopular ? 'border-sage scale-105' : 'border-neutral-200'
              }`}
            >
              {isPopular && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <span className="bg-sage text-white px-4 py-1 rounded-full text-sm font-medium">
                    Most Popular
                  </span>
                </div>
              )}

              <div className="p-8">
                <div className="flex items-center justify-center mb-4">
                  <div className={`w-12 h-12 ${getPlanColor(planKey)} rounded-xl flex items-center justify-center text-white`}>
                    {getPlanIcon(planKey)}
                  </div>
                </div>

                <h3 className="text-2xl font-bold text-neutral-900 text-center mb-2">
                  {plan.name}
                </h3>

                <div className="text-center mb-6">
                  <span className="text-4xl font-bold text-neutral-900">{plan.price}</span>
                  <span className="text-neutral-600">/month</span>
                </div>

                <ul className="space-y-4 mb-8">
                  {plan.features.map((feature, index) => (
                    <li key={index} className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-sage flex-shrink-0 mt-0.5" />
                      <span className="text-neutral-700">{feature}</span>
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => handleSubscribe(plan.priceId, plan.name)}
                  disabled={isLoadingPlan || isCurrent}
                  className={`w-full py-3 px-6 rounded-xl font-medium transition-all duration-200 flex items-center justify-center space-x-2 ${
                    isCurrent
                      ? 'bg-neutral-100 text-neutral-500 cursor-not-allowed'
                      : isPopular
                      ? 'bg-sage text-white hover:bg-sage/90 shadow-soft'
                      : 'bg-neutral-900 text-white hover:bg-neutral-800'
                  }`}
                >
                  {isLoadingPlan ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : isCurrent ? (
                    <span>Current Plan</span>
                  ) : (
                    <span>Get Started</span>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="text-center mt-12">
        <p className="text-neutral-600 mb-4">
          All plans include a 14-day free trial. No credit card required.
        </p>
        <p className="text-sm text-neutral-500">
          Need a custom solution? <a href="#" className="text-sage hover:underline">Contact our sales team</a>
        </p>
      </div>
    </div>
  );
};

export default PricingPlans;