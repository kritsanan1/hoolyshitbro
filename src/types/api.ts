export interface Profile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  updated_at: string | null;
}

export interface SocialAccount {
  id: string;
  platform: string;
  username: string;
  isConnected: boolean;
  followers?: number;
}

export interface PostAnalytics {
  views: number;
  likes: number;
  comments: number;
  shares: number;
}

export interface PostAuthor {
  name: string;
  avatarUrl?: string;
}

export interface Post {
  id: string;
  content: string;
  platforms: string[];
  status: 'published' | 'scheduled' | 'draft' | 'failed';
  author: PostAuthor;
  analytics?: PostAnalytics;
  scheduledDate?: string;
  publishedDate?: string;
  createdAt: string;
}

export interface Subscription {
  customer_id: string;
  subscription_id: string | null;
  subscription_status: string;
  price_id: string | null;
  current_period_start: number;
  current_period_end: number;
  cancel_at_period_end: boolean | null;
  payment_method_brand: string | null;
  payment_method_last4: string | null;
}