import React from 'react';
import { Calendar, Clock, MoreHorizontal, Play, Pause } from 'lucide-react';
import { Post } from '../../types/api';
import ErrorMessage from '../ui/ErrorMessage';
import { ListSkeleton } from '../ui/SkeletonLoader';

interface PostingQueueProps {
  posts: Post[] | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}

const PostingQueue: React.FC<PostingQueueProps> = ({ 
  posts, 
  loading, 
  error, 
  onRefresh 
}) => {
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

  const formatScheduledTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (date.getTime() - now.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return `${Math.round(diffInHours)}h`;
    } else if (diffInHours < 168) { // 7 days
      return `${Math.round(diffInHours / 24)}d`;
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
    }
  };

  const getTimeUntilPost = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = (date.getTime() - now.getTime()) / (1000 * 60);
    
    if (diffInMinutes < 60) {
      return `${Math.round(diffInMinutes)}m`;
    } else if (diffInMinutes < 1440) { // 24 hours
      return `${Math.round(diffInMinutes / 60)}h`;
    } else {
      return `${Math.round(diffInMinutes / 1440)}d`;
    }
  };

  return (
    <div className="bg-white rounded-2xl p-6 shadow-soft border border-neutral-100">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-neutral-900">Posting Queue</h2>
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
        <ListSkeleton items={3} />
      ) : posts && posts.length > 0 ? (
        <div className="space-y-3">
          {posts.map((post) => (
            <div
              key={post.id}
              className="p-4 border border-neutral-200 rounded-xl hover:border-neutral-300 transition-all duration-200 group"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <div className="flex items-center space-x-1">
                      {post.platforms.map((platform, index) => (
                        <span key={index} className="text-sm">
                          {getPlatformIcon(platform)}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center space-x-1 text-xs text-neutral-500">
                      <Clock className="w-3 h-3" />
                      <span>in {getTimeUntilPost(post.scheduledDate!)}</span>
                    </div>
                  </div>
                  <p className="text-sm text-neutral-900 mb-2 line-clamp-2">
                    {post.content}
                  </p>
                  <div className="flex items-center text-xs text-neutral-500">
                    <Calendar className="w-3 h-3 mr-1" />
                    {new Date(post.scheduledDate!).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>
                
                <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                  <button className="p-1 hover:bg-neutral-100 rounded-lg transition-colors duration-200">
                    <Play className="w-3 h-3 text-emerald-600" />
                  </button>
                  <button className="p-1 hover:bg-neutral-100 rounded-lg transition-colors duration-200">
                    <Pause className="w-3 h-3 text-amber-600" />
                  </button>
                  <button className="p-1 hover:bg-neutral-100 rounded-lg transition-colors duration-200">
                    <MoreHorizontal className="w-3 h-3 text-neutral-500" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-neutral-500">
                  By {post.author.name}
                </span>
                <span className="text-xs font-medium text-sage">
                  {formatScheduledTime(post.scheduledDate!)}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8">
          <Calendar className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
          <p className="text-neutral-600 mb-2">No scheduled posts</p>
          <p className="text-sm text-neutral-500">Schedule posts to see them here</p>
        </div>
      )}
    </div>
  );
};

export default PostingQueue;