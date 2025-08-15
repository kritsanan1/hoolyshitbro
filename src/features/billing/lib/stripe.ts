export const SUBSCRIPTION_PLANS = {
  STARTER: {
    name: 'Starter',
    price: '$19',
    priceId: 'REPLACE_WITH_YOUR_STARTER_PRICE_ID',
    features: [
      '5 Social Accounts',
      '50 Scheduled Posts/Month',
      'Content Calendar',
      'Basic Analytics',
    ],
  },
  PROFESSIONAL: {
    name: 'Professional',
    price: '$49',
    priceId: 'REPLACE_WITH_YOUR_PROFESSIONAL_PRICE_ID',
    features: [
      '15 Social Accounts',
      'Unlimited Scheduled Posts',
      'AI Content Generator',
      'Advanced Analytics',
      'Team Collaboration (3 users)',
    ],
  },
  ENTERPRISE: {
    name: 'Enterprise',
    price: 'Custom',
    priceId: '',
    features: [
      'Unlimited Social Accounts',
      'Dedicated Account Manager',
      'Custom Integrations',
      'Advanced Security & SSO',
      'Priority Support',
    ],
  },
};