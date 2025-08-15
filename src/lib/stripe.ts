import { loadStripe } from '@stripe/stripe-js';

// Initialize Stripe
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY!);

export { stripePromise };

// Stripe configuration
export const STRIPE_CONFIG = {
  publishableKey: import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY,
  currency: 'usd',
  country: 'US',
} as const;

// Product/Price IDs (these would come from your Stripe Dashboard)
export const STRIPE_PRICES = {
  STARTER: 'price_starter_monthly', // Replace with actual price ID
  PROFESSIONAL: 'price_professional_monthly', // Replace with actual price ID
  ENTERPRISE: 'price_enterprise_monthly', // Replace with actual price ID
} as const;

// Subscription plans
export const SUBSCRIPTION_PLANS = {
  STARTER: {
    name: 'Starter',
    price: '$29',
    priceId: STRIPE_PRICES.STARTER,
    features: [
      'Up to 5 social accounts',
      'Basic analytics',
      '100 scheduled posts/month',
      'Email support'
    ]
  },
  PROFESSIONAL: {
    name: 'Professional',
    price: '$79',
    priceId: STRIPE_PRICES.PROFESSIONAL,
    features: [
      'Up to 15 social accounts',
      'Advanced analytics',
      'Unlimited scheduled posts',
      'Team collaboration',
      'Priority support'
    ]
  },
  ENTERPRISE: {
    name: 'Enterprise',
    price: '$199',
    priceId: STRIPE_PRICES.ENTERPRISE,
    features: [
      'Unlimited social accounts',
      'Custom analytics',
      'White-label options',
      'Dedicated account manager',
      '24/7 phone support'
    ]
  }
} as const;