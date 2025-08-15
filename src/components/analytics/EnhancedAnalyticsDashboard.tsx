import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Users, Eye, Heart, MessageCircle, Share, Calendar, RefreshCw } from 'lucide-react';
import { supabase } from '../../integrations/supabase/client';
import LoadingSpinner from '../ui/LoadingSpinner';
import ErrorMessage from '../ui/ErrorMessage';

interface AnalyticsOverview {
  totalPosts: number;
  totalClicks: number;
  totalEngagements: number;
  averageEngagementRate: number;
  platformBreakdown: PlatformAnalytics[];
  timeRangeStats: {
    startDate: string;
    endDate: string;
    postsThisPeriod: number;
    engagementGrowth: number;
  };
  topPerformingPosts: Array<{
    id: string;
    content: string;
    platform: string;
    metrics: any;
  }>;
}

interface PlatformAnalytics {
  platform: string;
  totalPosts: number;
  totalClicks: number;
  totalLikes: number;
  totalComments: number;
  totalShares: number;
  totalImpressions: number;
  averageEngagement: number;
  topPerformingPost?: {
    id: string;
    content: string;
    metrics: any;
  };
}

const EnhancedAnalyticsDashboard: React.FC = () => {
  const [analytics, setAnalytics] = useState<AnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 days ago
    endDate: new Date().toISOString().split('T')[0]
  });
  const [selectedPlatform, setSelectedPlatform] = useState<string>('all');

  const fetchAnalytics = async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        overview: 'true',
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
      });

      if (selectedPlatform !== 'all') {
        params.append('platform', selectedPlatform);
      }

      const { data, error: analyticsError } = await supabase.functions.invoke('ayrshare-analytics', {
        body: { queryParams: params.toString() }
      });

      if (analyticsError) {
        throw new Error(analyticsError.message);
      }

      setAnalytics(data.overview);
    } catch (err) {
      console.error('Failed to fetch analytics:', err);
      setError(err instanceof Error ? err.message : 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [dateRange, selectedPlatform]);

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const getPlatformIcon = (platform: string): string => {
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

  const getPlatformColor = (platform: string): string => {
    const colors: Record<string, string> = {
      facebook: 'bg-blue-500',
      twitter: 'bg-sky-500',
      instagram: 'bg-pink-500',
      linkedin: 'bg-blue-600',
      youtube: 'bg-red-500',
      tiktok: 'bg-neutral-800',
    };
    return colors[platform] || 'bg-neutral-500';
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="flex items-center justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <ErrorMessage message={error} onRetry={fetchAnalytics} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 sm:mb-8 gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-neutral-900 mb-2">Analytics Dashboard</h1>
          <p className="text-sm sm:text-base text-neutral-600">Track your social media performance across platforms</p>
        </div>
        
        <div className="flex items-center space-x-3">
          <button
            onClick={fetchAnalytics}
            className="px-4 py-2 border border-neutral-200 rounded-xl font-medium text-neutral-700 hover:bg-neutral-50 transition-colors duration-200 flex items-center space-x-2"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Date Range and Platform Filter */}
      <div className="mb-6 p-4 bg-white rounded-xl border border-neutral-200">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-2">Start Date</label>
            <input
              type="date"
              value={dateRange.startDate}
              onChange={(e) => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
              className="w-full px-3 py-2 border border-neutral-200 rounded-lg focus:ring-2 focus:ring-sage/20 focus:border-sage"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-2">End Date</label>
            <input
              type="date"
              value={dateRange.endDate}
              onChange={(e) => setDateRange(prev => ({ ...prev, endDate: e.target.value }))}
              className="w-full px-3 py-2 border border-neutral-200 rounded-lg focus:ring-2 focus:ring-sage/20 focus:border-sage"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-2">Platform</label>
            <select
              value={selectedPlatform}
              onChange={(e) => setSelectedPlatform(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-200 rounded-lg focus:ring-2 focus:ring-sage/20 focus:border-sage"
            >
              <option value="all">All Platforms</option>
              {analytics?.platformBreakdown.map(platform => (
                <option key={platform.platform} value={platform.platform}>
                  {platform.platform.charAt(0).toUpperCase() + platform.platform.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {analytics && (
        <>
          {/* Overview Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
            <div className="bg-white rounded-xl p-4 sm:p-6 shadow-soft border border-neutral-100">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-sage/10 rounded-xl flex items-center justify-center">
                  <BarChart3 className="w-5 h-5 text-sage" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-neutral-900">
                    {formatNumber(analytics.totalPosts)}
                  </div>
                  <div className="text-sm text-neutral-600">Total Posts</div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl p-4 sm:p-6 shadow-soft border border-neutral-100">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-warm-blue/10 rounded-xl flex items-center justify-center">
                  <Eye className="w-5 h-5 text-warm-blue" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-neutral-900">
                    {formatNumber(analytics.totalClicks)}
                  </div>
                  <div className="text-sm text-neutral-600">Total Clicks</div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl p-4 sm:p-6 shadow-soft border border-neutral-100">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-dusty-purple/10 rounded-xl flex items-center justify-center">
                  <Heart className="w-5 h-5 text-dusty-purple" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-neutral-900">
                    {formatNumber(analytics.totalEngagements)}
                  </div>
                  <div className="text-sm text-neutral-600">Total Engagements</div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl p-4 sm:p-6 shadow-soft border border-neutral-100">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-soft-emerald/10 rounded-xl flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-soft-emerald" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-neutral-900">
                    {analytics.averageEngagementRate.toFixed(1)}%
                  </div>
                  <div className="text-sm text-neutral-600">Avg Engagement</div>
                </div>
              </div>
            </div>
          </div>

          {/* Platform Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 mb-6 sm:mb-8">
            <div className="bg-white rounded-xl p-6 shadow-soft border border-neutral-100">
              <h3 className="text-lg font-semibold text-neutral-900 mb-4">Platform Performance</h3>
              <div className="space-y-4">
                {analytics.platformBreakdown.map((platform) => (
                  <div key={platform.platform} className="flex items-center justify-between p-3 bg-neutral-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="flex items-center space-x-2">
                        <span className="text-lg">{getPlatformIcon(platform.platform)}</span>
                        <span className="font-medium capitalize">{platform.platform}</span>
                      </div>
                      <div className="text-sm text-neutral-600">
                        {platform.totalPosts} posts
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-neutral-900">
                        {formatNumber(platform.totalClicks)} clicks
                      </div>
                      <div className="text-sm text-neutral-600">
                        {platform.averageEngagement.toFixed(1)}% engagement
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-soft border border-neutral-100">
              <h3 className="text-lg font-semibold text-neutral-900 mb-4">Platform Distribution</h3>
              <div className="space-y-3">
                {analytics.platformBreakdown.map((platform) => {
                  const percentage = (platform.totalPosts / analytics.totalPosts) * 100;
                  return (
                    <div key={platform.platform}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center space-x-2">
                          <span className="text-sm">{getPlatformIcon(platform.platform)}</span>
                          <span className="text-sm font-medium capitalize">{platform.platform}</span>
                        </div>
                        <span className="text-sm text-neutral-600">{percentage.toFixed(1)}%</span>
                      </div>
                      <div className="w-full bg-neutral-200 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full ${getPlatformColor(platform.platform)}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Top Performing Posts */}
          <div className="bg-white rounded-xl p-6 shadow-soft border border-neutral-100">
            <h3 className="text-lg font-semibold text-neutral-900 mb-4">Top Performing Posts</h3>
            
            {analytics.topPerformingPosts.length > 0 ? (
              <div className="space-y-4">
                {analytics.topPerformingPosts.slice(0, 5).map((post, index) => (
                  <div key={post.id} className="flex items-start space-x-4 p-4 bg-neutral-50 rounded-lg">
                    <div className="w-8 h-8 bg-sage/10 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-semibold text-sage">#{index + 1}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-2">
                        <span className="text-sm">{getPlatformIcon(post.platform)}</span>
                        <span className="text-sm font-medium capitalize">{post.platform}</span>
                      </div>
                      <p className="text-sm text-neutral-900 mb-2 line-clamp-2">{post.content}</p>
                      <div className="flex items-center space-x-4 text-xs text-neutral-600">
                        <div className="flex items-center space-x-1">
                          <Eye className="w-3 h-3" />
                          <span>{formatNumber(post.metrics.clicks || 0)}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Heart className="w-3 h-3" />
                          <span>{formatNumber(post.metrics.likes || 0)}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <MessageCircle className="w-3 h-3" />
                          <span>{formatNumber(post.metrics.comments || 0)}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Share className="w-3 h-3" />
                          <span>{formatNumber(post.metrics.shares || 0)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-neutral-500">
                <BarChart3 className="w-12 h-12 mx-auto mb-3 text-neutral-300" />
                <p>No performance data available yet</p>
                <p className="text-sm">Start posting to see analytics here</p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default EnhancedAnalyticsDashboard;
