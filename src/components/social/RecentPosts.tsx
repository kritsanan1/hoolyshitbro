import React from 'react';
import { MoreHorizontal, Eye, Heart, MessageCircle, Share, Calendar } from 'lucide-react';
import { Post } from '../../types/api';
import ErrorMessage from '../ui/ErrorMessage';
import { ListSkeleton } from '../ui/SkeletonLoader';

interface RecentPostsProps {
  posts: Post[] | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}

const RecentPosts: React.FC<RecentPostsProps> = ({ 
  posts, 
  loading, 
  error, 
  onRefresh 
}) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'published':
        return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'scheduled':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'draft':
        return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'failed':
        return 'bg-red-100 text-red-700 border-red-200';
      default:
        return 'bg-neutral-100 text-neutral-700 border-neutral-200';
    }
  };

  const getPlatformIcon = (platform: string) => {
    const icons: Record<string, string> = {
      facebook: '📘',
      twitter: '🐦',
      instagram: '📷',
      linkedin: '💼',
      youtube: '📺',
      tiktok: '🎵',
    };
    return icons[platform] || '📱';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1)}M`;
    }
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K`;
    }
    return num.toString();
  };

  return (
    <div className="bg-white rounded-2xl p-6 shadow-soft border border-neutral-100">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-neutral-900">Recent Posts</h2>
        <button 
          onClick={onRefresh}
          className="text-sage hover:text-sage/80 text-sm font-medium transition-colors duration-200"
        >
          Refresh
        </button>
      </div>

      {error && (
        <ErrorMessage 
          message={error} 
          onRetry={onRefresh}
          className="mb-6"
        />
      )}

      {loading ? (
        <ListSkeleton items={5} />
      ) : posts && posts.length > 0 ? (
        <div className="space-y-4">
          {posts.map((post) => (
            <div
              key={post.id}
              className="p-4 border border-neutral-200 rounded-xl hover:border-neutral-300 transition-all duration-200 hover:shadow-soft"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <span className={`px-2 py-1 rounded-lg text-xs font-medium border ${getStatusColor(post.status)}`}>
                      {post.status}
                    </span>
                    <div className="flex items-center space-x-1">
                      {post.platforms.map((platform, index) => (
                        <span key={index} className="text-sm">
                          {getPlatformIcon(platform)}
                        </span>
                      ))}
                    </div>
                  </div>
                  <p className="text-neutral-900 mb-2 line-clamp-2">{post.content}</p>
                  <div className="flex items-center text-xs text-neutral-500">
                    <Calendar className="w-3 h-3 mr-1" />
                    {post.publishedDate 
                      ? `Published ${formatDate(post.publishedDate)}`
                      : post.scheduledDate 
                        ? `Scheduled for ${formatDate(post.scheduledDate)}`
                        : `Created ${formatDate(post.createdAt)}`
                    }
                  </div>
                </div>
                <button className="p-1 hover:bg-neutral-100 rounded-lg transition-colors duration-200">
                  <MoreHorizontal className="w-4 h-4 text-neutral-500" />
                </button>
              </div>

              {post.analytics && post.status === 'published' && (
                <div className="grid grid-cols-4 gap-4 pt-3 border-t border-neutral-100">
                  <div className="text-center">
                    <div className="flex items-center justify-center space-x-1 text-neutral-500 mb-1">
                      <Eye className="w-3 h-3" />
                      <span className="text-xs">Views</span>
                    </div>
                    <div className="font-semibold text-neutral-900 text-sm">
                      {formatNumber(post.analytics.views)}
                    </div>
                  </div>
                  
                  <div className="text-center">
                    <div className="flex items-center justify-center space-x-1 text-neutral-500 mb-1">
                      <Heart className="w-3 h-3" />
                      <span className="text-xs">Likes</span>
                    </div>
                    <div className="font-semibold text-neutral-900 text-sm">
                      {formatNumber(post.analytics.likes)}
                    </div>
                  </div>
                  
                  <div className="text-center">
                    <div className="flex items-center justify-center space-x-1 text-neutral-500 mb-1">
                      <MessageCircle className="w-3 h-3" />
                      <span className="text-xs">Comments</span>
                    </div>
                    <div className="font-semibold text-neutral-900 text-sm">
                      {formatNumber(post.analytics.comments)}
                    </div>
                  </div>
                  
                  <div className="text-center">
                    <div className="flex items-center justify-center space-x-1 text-neutral-500 mb-1">
                      <Share className="w-3 h-3" />
                      <span className="text-xs">Shares</span>
                    </div>
                    <div className="font-semibold text-neutral-900 text-sm">
                      {formatNumber(post.analytics.shares)}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <p className="text-neutral-600 mb-4">No posts found.</p>
          <p className="text-sm text-neutral-500">Create your first post to get started!</p>
        </div>
      )}
    </div>
  );
};

export default RecentPosts;