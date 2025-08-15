import React, { useState } from 'react';
import { X, Image, Calendar, Send } from 'lucide-react';
import { SocialAccount } from '../../types/api';
import LoadingSpinner from '../ui/LoadingSpinner';

interface PostComposerProps {
  accounts: SocialAccount[];
  onClose: () => void;
  onSubmit: (postData: any) => Promise<void>;
  loading: boolean;
  initialContent?: string;
}

const PostComposer: React.FC<PostComposerProps> = ({ 
  accounts, 
  onClose, 
  onSubmit, 
  loading,
  initialContent = ''
}) => {
  const [content, setContent] = useState(initialContent);
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [mediaUrls] = useState<string[]>([]);

  const handlePlatformToggle = (platform: string) => {
    setSelectedPlatforms(prev => 
      prev.includes(platform)
        ? prev.filter(p => p !== platform)
        : [...prev, platform]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!content.trim() || selectedPlatforms.length === 0) {
      return;
    }

    const postData = {
      post: content.trim(),
      platforms: selectedPlatforms,
      scheduleDate: scheduledDate && scheduledTime 
        ? new Date(`${scheduledDate}T${scheduledTime}`).toISOString()
        : undefined,
      media_urls: mediaUrls.filter(url => url.trim()),
    };

    await onSubmit(postData);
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

  const getPlatformColor = (platform: string) => {
    const colors: Record<string, string> = {
      facebook: 'border-blue-500 bg-blue-50',
      twitter: 'border-sky-500 bg-sky-50',
      instagram: 'border-pink-500 bg-pink-50',
      linkedin: 'border-blue-600 bg-blue-50',
      youtube: 'border-red-500 bg-red-50',
      tiktok: 'border-neutral-800 bg-neutral-50',
    };
    return colors[platform] || 'border-neutral-500 bg-neutral-50';
  };

  return (
    <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-xl border border-neutral-200 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-neutral-200">
          <h2 className="text-xl font-semibold text-neutral-900">Create New Post</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-neutral-100 rounded-lg transition-colors duration-200"
          >
            <X className="w-5 h-5 text-neutral-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {/* Content Input */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-neutral-700 mb-2">
              Post Content
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="What's on your mind?"
              rows={6}
              className="w-full px-4 py-3 border border-neutral-200 rounded-xl focus:ring-2 focus:ring-sage/20 focus:border-sage transition-all duration-200 resize-none"
              required
            />
            <div className="flex items-center justify-between mt-2">
              <span className="text-xs text-neutral-500">
                {content.length}/280 characters
              </span>
              <button
                type="button"
                className="text-sage hover:text-sage/80 text-sm font-medium transition-colors duration-200 flex items-center space-x-1"
              >
                <Image className="w-4 h-4" />
                <span>Add Media</span>
              </button>
            </div>
          </div>

          {/* Platform Selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-neutral-700 mb-3">
              Select Platforms
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {accounts.map((account) => (
                <button
                  key={account.id}
                  type="button"
                  onClick={() => handlePlatformToggle(account.platform)}
                  className={`p-3 border-2 rounded-xl transition-all duration-200 ${
                    selectedPlatforms.includes(account.platform)
                      ? `${getPlatformColor(account.platform)} border-opacity-100`
                      : 'border-neutral-200 hover:border-neutral-300'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <span className="text-lg">{getPlatformIcon(account.platform)}</span>
                    <div className="text-left">
                      <div className="text-sm font-medium text-neutral-900 capitalize">
                        {account.platform}
                      </div>
                      <div className="text-xs text-neutral-600">
                        @{account.username}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
            {selectedPlatforms.length === 0 && (
              <p className="text-sm text-red-600 mt-2">Please select at least one platform</p>
            )}
          </div>

          {/* Scheduling */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-neutral-700 mb-3">
              Schedule Post (Optional)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <input
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full px-4 py-3 border border-neutral-200 rounded-xl focus:ring-2 focus:ring-sage/20 focus:border-sage transition-all duration-200"
                />
              </div>
              <div>
                <input
                  type="time"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className="w-full px-4 py-3 border border-neutral-200 rounded-xl focus:ring-2 focus:ring-sage/20 focus:border-sage transition-all duration-200"
                />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-end space-y-3 sm:space-y-0 sm:space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-6 py-3 border border-neutral-200 rounded-xl font-medium text-neutral-700 hover:bg-neutral-50 transition-colors duration-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !content.trim() || selectedPlatforms.length === 0}
              className="w-full sm:w-auto bg-sage text-white px-6 py-3 rounded-xl font-medium hover:bg-sage/90 transition-colors duration-200 flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <LoadingSpinner size="sm" />
              ) : (
                <>
                  {scheduledDate ? <Calendar className="w-4 h-4" /> : <Send className="w-4 h-4" />}
                  <span>{scheduledDate ? 'Schedule Post' : 'Publish Now'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PostComposer;