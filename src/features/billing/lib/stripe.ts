export interface Plan {
  name: string;
  price: string;
  priceId: string;
  features: string[];
}

interface SubscriptionPlans {
  [key: string]: Plan;
}

export const SUBSCRIPTION_PLANS: SubscriptionPlans = {
  STARTER: {
    name: 'Starter',
    price: '$29',
    priceId: 'price_starter_monthly', // Replace with your actual Price ID
    features: [
      '5 Social Accounts',
      'Content Calendar',
      'Basic Analytics',
      '1 Team Member',
    ],
  },
  PROFESSIONAL: {
    name: 'Professional',
    price: '$79',
    priceId: 'price_professional_monthly', // Replace with your actual Price ID
    features: [
      '15 Social Accounts',
      'Advanced Content Calendar',
      'Detailed Analytics',
      '5 Team Members',
      'Content Ideation Tools',
    ],
  },
  ENTERPRISE: {
    name: 'Enterprise',
    price: 'Custom',
    priceId: 'price_enterprise_monthly', // Replace with your actual Price ID
    features: [
      'Unlimited Social Accounts',
      'Full Collaboration Suite',
      'Custom Reporting',
      'Dedicated Support',
      'Advanced Security',
    ],
  },
};