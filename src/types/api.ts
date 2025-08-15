export interface SocialAccount {
  id: string;
  platform: string;
  username: string;
  isConnected: boolean;
  followers?: number;
}

export interface Post {
  id: string;
  content: string;
  platforms: string[];
  status: 'published' | 'scheduled' | 'draft' | 'failed';
  author: { name: string };
  createdAt: string;
  scheduledDate?: string;
  publishedDate?: string;
  analytics?: {
    views: number;
    likes: number;
    comments: number;
    shares: number;
  };
}

export interface Subscription {
  price_id: string;
  subscription_status: 'active' | 'trialing' | 'past_due' | 'canceled' | 'unpaid';
  current_period_start: number;
  current_period_end: number;
  payment_method_brand?: string;
  payment_method_last4?: string;
  cancel_at_period_end?: boolean;
}