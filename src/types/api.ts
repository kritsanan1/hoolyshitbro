export interface Profile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  updated_at: string;
}

export interface SocialAccount {
  id: string;
  platform: string;
  username: string;
  isConnected: boolean;
  followers?: number;
}

export interface PostAuthor {
  name: string;
  avatarUrl?: string;
}

export interface Post {
  id: string;
  content: string;
  platforms: string[];
  status: 'draft' | 'scheduled' | 'published' | 'failed';
  author: PostAuthor;
  scheduledDate?: string;
  publishedDate?: string;
  createdAt: string;
  analytics?: {
    views: number;
    likes: number;
    comments: number;
    shares: number;
  };
}

export interface Subscription {
  customer_id: string;
  subscription_id: string;
  subscription_status: 'active' | 'trialing' | 'past_due' | 'canceled' | 'unpaid' | 'incomplete' | 'incomplete_expired';
  price_id: string;
  current_period_start: number;
  current_period_end: number;
  cancel_at_period_end: boolean;
  payment_method_brand: string | null;
  payment_method_last4: string | null;
}

export interface Asset {
  id: string;
  user_id: string;
  name: string;
  type: string;
  size: number;
  url: string;
  created_at: string;
  updated_at: string;
}