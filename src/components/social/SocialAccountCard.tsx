import React from 'react';
import { MoreHorizontal, Users, TrendingUp, Settings } from 'lucide-react';
import { SocialAccount } from '../../types/api';

interface SocialAccountCardProps {
  account: SocialAccount;
  onRefresh: () => void;
}

const SocialAccountCard: React.FC<SocialAccountCardProps> = ({ account, onRefresh }) => {
  const getPlatformIcon = (platform: string) => {
    // In a real app, you'd use actual platform icons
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
      facebook: 'bg-blue-500',
      twitter: 'bg-sky-500',
      instagram: 'bg-pink-500',
      linkedin: 'bg-blue-600',
      youtube: 'bg-red-500',
      tiktok: 'bg-black',
    };
    return colors[platform] || 'bg-neutral-500';
  };

  const formatFollowers = (count: number = 0) => {
    if (count >= 1000000) {
      return `${(count / 1000000).toFixed(1)}M`;
    }
    if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}K`;
    }
    return count.toString();
  };

  return (
    <div className="bg-white rounded-2xl p-6 shadow-soft border border-neutral-100 hover:shadow-medium transition-all duration-250">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className={`w-10 h-10 ${getPlatformColor(account.platform)} rounded-xl flex items-center justify-center text-white font-semibold`}>
            {getPlatformIcon(account.platform)}
          </div>
          <div>
            <h3 className="font-semibold text-neutral-900 capitalize">{account.platform}</h3>
            <p className="text-sm text-neutral-600">@{account.username}</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-1">
          <div className={`w-3 h-3 rounded-full ${
            account.isConnected ? 'bg-emerald-500' : 'bg-red-500'
          }`} />
          <button className="p-1 hover:bg-neutral-100 rounded-lg transition-colors duration-200">
            <MoreHorizontal className="w-4 h-4 text-neutral-500" />
          </button>
        </div>
      </div>

      {account.isConnected ? (
        <>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <Users className="w-4 h-4 text-neutral-500" />
              <span className="text-sm text-neutral-600">Followers</span>
            </div>
            <span className="font-semibold text-neutral-900">
              {formatFollowers(account.followers)}
            </span>
          </div>

          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <TrendingUp className="w-4 h-4 text-emerald-500" />
              <span className="text-sm text-neutral-600">Growth</span>
            </div>
            <span className="text-sm font-medium text-emerald-600">+2.3%</span>
          </div>

          <div className="flex items-center space-x-2">
            <button 
              onClick={onRefresh}
              className="flex-1 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 py-2 px-4 rounded-lg text-sm font-medium transition-colors duration-200"
            >
              Refresh
            </button>
            <button className="p-2 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors duration-200">
              <Settings className="w-4 h-4 text-neutral-700" />
            </button>
          </div>
        </>
      ) : (
        <div className="text-center py-4">
          <p className="text-sm text-neutral-600 mb-3">Account not connected</p>
          <button className="bg-sage text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-sage/90 transition-colors duration-200">
            Connect Account
          </button>
        </div>
      )}
    </div>
  );
};

export default SocialAccountCard;