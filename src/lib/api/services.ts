import { supabaseApi } from './apiClient';
import { supabase } from '../../integrations/supabase/client';
import {
  Post,
  Asset,
  Profile,
  ContentPillar,
  SocialAccount,
  PostAnalytics,
  Subscription
} from '../../types/api';

// User Profile Service
export const profileService = {
  async getProfile(userId: string) {
    return supabaseApi.select<Profile>('profiles', '*', { count: 'exact' });
  },

  async updateProfile(userId: string, data: Partial<Profile>) {
    return supabaseApi.update<Profile>('profiles', data, { id: userId });
  },

  async createProfile(data: Omit<Profile, 'id'>) {
    return supabaseApi.insert<Profile>('profiles', data);
  }
};

// Content Pillars Service
export const contentPillarsService = {
  async getContentPillars(userId: string) {
    return supabaseApi.select<ContentPillar>(
      'content_pillars', 
      '*, content_types, kpis',
      { count: 'exact' }
    );
  },

  async createContentPillar(data: Omit<ContentPillar, 'id' | 'created_at'>) {
    return supabaseApi.insert<ContentPillar>('content_pillars', data);
  },

  async updateContentPillar(id: string, data: Partial<ContentPillar>) {
    return supabaseApi.update<ContentPillar>('content_pillars', data, { id });
  },

  async deleteContentPillar(id: string) {
    return supabaseApi.delete('content_pillars', { id });
  }
};

// Posts Service
export const postsService = {
  async getPosts(userId: string, params?: {
    status?: string;
    platform?: string;
    limit?: number;
    offset?: number;
  }) {
    const { data, error } = await supabaseApi.select<Post>(
      'posts',
      '*, author:profiles(*), analytics:post_analytics(*)',
      { count: 'exact' }
    );
    return { data, error };
  },

  async createPost(data: Omit<Post, 'id' | 'createdAt'>) {
    return supabaseApi.insert<Post>('posts', data);
  },

  async updatePost(id: string, data: Partial<Post>) {
    return supabaseApi.update<Post>('posts', data, { id });
  },

  async deletePost(id: string) {
    return supabaseApi.delete('posts', { id });
  },

  async schedulePost(id: string, scheduledDate: string) {
    return supabaseApi.update<Post>('posts', {
      status: 'scheduled',
      scheduledDate
    }, { id });
  },

  async publishPost(id: string) {
    return supabaseApi.update<Post>('posts', {
      status: 'published',
      publishedDate: new Date().toISOString()
    }, { id });
  }
};

// Analytics Service
export const analyticsService = {
  async getPostAnalytics(postId: string) {
    return supabaseApi.select<PostAnalytics>(
      'post_analytics',
      '*',
      { count: 'exact' }
    );
  },

  async getChannelAnalytics(userId: string, timeRange?: string) {
    // This would typically aggregate data from multiple sources
    const { data, error } = await supabaseApi.select<any>(
      'channel_analytics',
      '*'
    );
    return { data, error };
  },

  async getContentPerformance(userId: string, params?: {
    startDate?: string;
    endDate?: string;
    platform?: string;
  }) {
    return supabaseApi.select<any>(
      'content_performance',
      '*'
    );
  }
};

// Assets Service
export const assetsService = {
  async getAssets(userId: string, params?: {
    type?: string;
    starred?: boolean;
    limit?: number;
    offset?: number;
  }) {
    return supabaseApi.select<Asset>(
      'assets',
      '*',
      { count: 'exact' }
    );
  },

  async uploadAsset(file: File, userId: string) {
    try {
      // Upload file to Supabase Storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${userId}/${Date.now()}.${fileExt}`;
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('assets')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('assets')
        .getPublicUrl(fileName);

      // Create asset record
      const assetData = {
        user_id: userId,
        name: file.name,
        type: file.type,
        size: file.size,
        file_path: fileName,
        url: publicUrl,
        created_at: new Date().toISOString()
      };

      return supabaseApi.insert<Asset>('assets', assetData);
    } catch (error) {
      return {
        data: null,
        error: {
          message: error instanceof Error ? error.message : 'Upload failed'
        }
      };
    }
  },

  async deleteAsset(id: string, filePath: string) {
    // Delete from storage
    await supabase.storage.from('assets').remove([filePath]);
    
    // Delete record
    return supabaseApi.delete('assets', { id });
  },

  async toggleAssetStar(id: string, starred: boolean) {
    return supabaseApi.update<Asset>('assets', { starred }, { id });
  }
};

// Social Accounts Service
export const socialAccountsService = {
  async getConnectedAccounts(userId: string) {
    return supabaseApi.select<SocialAccount>(
      'social_accounts',
      '*'
    );
  },

  async connectAccount(data: Omit<SocialAccount, 'id'>) {
    return supabaseApi.insert<SocialAccount>('social_accounts', data);
  },

  async disconnectAccount(id: string) {
    return supabaseApi.update<SocialAccount>('social_accounts', {
      isConnected: false
    }, { id });
  }
};

// Ideas Service
export const ideasService = {
  async generateIdeas(params: {
    topic?: string;
    industry?: string;
    tone?: string;
    count?: number;
  }) {
    try {
      // Call Supabase Edge Function for Gemini AI
      const { data, error } = await supabase.functions.invoke('gemini-generate-ideas', {
        body: params
      });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return {
        data: null,
        error: {
          message: error instanceof Error ? error.message : 'Failed to generate ideas'
        }
      };
    }
  },

  async saveIdea(data: {
    title: string;
    description: string;
    tags?: string[];
    user_id: string;
  }) {
    return supabaseApi.insert('ideas', data);
  },

  async getIdeas(userId: string) {
    return supabaseApi.select('ideas', '*', { count: 'exact' });
  }
};

// Collaboration Service
export const collaborationService = {
  async getTeamMembers(teamId: string) {
    return supabaseApi.select('team_members', '*, profile:profiles(*)');
  },

  async inviteTeamMember(data: {
    team_id: string;
    email: string;
    role: string;
  }) {
    return supabaseApi.insert('team_invitations', data);
  },

  async getActivity(userId: string, limit: number = 10) {
    return supabaseApi.select('activity_feed', '*', { count: 'exact' });
  }
};

// Billing Service
export const billingService = {
  async getSubscription(userId: string) {
    return supabaseApi.select<Subscription>('subscriptions', '*');
  },

  async createCheckoutSession(priceId: string) {
    try {
      const { data, error } = await supabase.functions.invoke('create-checkout-session', {
        body: { priceId }
      });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return {
        data: null,
        error: {
          message: error instanceof Error ? error.message : 'Failed to create checkout session'
        }
      };
    }
  },

  async createPortalSession() {
    try {
      const { data, error } = await supabase.functions.invoke('create-portal-session');

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return {
        data: null,
        error: {
          message: error instanceof Error ? error.message : 'Failed to create portal session'
        }
      };
    }
  }
};

// Ayrshare Service (Social Media Posting)
export const ayrshareService = {
  async getConnectedAccounts() {
    try {
      const { data, error } = await supabase.functions.invoke('ayrshare-accounts');
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return {
        data: null,
        error: {
          message: error instanceof Error ? error.message : 'Failed to get connected accounts'
        }
      };
    }
  },

  async postToSocial(data: {
    post: string;
    platforms: string[];
    mediaUrls?: string[];
    scheduleDate?: string;
  }) {
    try {
      const { data: result, error } = await supabase.functions.invoke('ayrshare-post', {
        body: data
      });
      if (error) throw error;
      return { data: result, error: null };
    } catch (error) {
      return {
        data: null,
        error: {
          message: error instanceof Error ? error.message : 'Failed to post to social media'
        }
      };
    }
  },

  async getPostHistory() {
    try {
      const { data, error } = await supabase.functions.invoke('ayrshare-history');
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return {
        data: null,
        error: {
          message: error instanceof Error ? error.message : 'Failed to get post history'
        }
      };
    }
  },

  async getAnalytics(postId: string) {
    try {
      const { data, error } = await supabase.functions.invoke('ayrshare-analytics', {
        body: { postId }
      });
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return {
        data: null,
        error: {
          message: error instanceof Error ? error.message : 'Failed to get analytics'
        }
      };
    }
  }
};

// Export all services
export const apiServices = {
  profile: profileService,
  contentPillars: contentPillarsService,
  posts: postsService,
  analytics: analyticsService,
  assets: assetsService,
  socialAccounts: socialAccountsService,
  ideas: ideasService,
  collaboration: collaborationService,
  billing: billingService,
  ayrshare: ayrshareService
};
