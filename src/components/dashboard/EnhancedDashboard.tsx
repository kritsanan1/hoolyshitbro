import React, { useState, useEffect } from 'react';
import { 
  BarChart, 
  TrendingUp, 
  Users, 
  Calendar,
  MessageSquare,
  PlusCircle,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useApi } from '../../hooks/useApi';
import { useContentPillars } from '../../hooks/useContentPillars';
import { apiServices } from '../../lib/api/services';
import { EnhancedErrorBoundary } from '../ui/EnhancedErrorBoundary';
import { 
  LoadingSpinner, 
  SkeletonCard, 
  DataWrapper,
  ErrorMessage,
  InlineLoading
} from '../ui/LoadingStates';
import QuickActions from './QuickActions';
import RecentActivity from './RecentActivity';
import UpcomingDeadlines from './UpcomingDeadlines';
import ContentPillars from './ContentPillars';

interface DashboardStats {
  totalPosts: number;
  totalEngagement: number;
  activeAccounts: number;
  scheduledPosts: number;
}

const StatCard: React.FC<{
  title: string;
  value: string | number;
  change?: string;
  icon: React.ReactNode;
  loading?: boolean;
}> = ({ title, value, change, icon, loading = false }) => (
  <div className="bg-white p-6 rounded-2xl shadow-soft border border-neutral-100">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-neutral-600">{title}</p>
        {loading ? (
          <div className="h-8 w-20 bg-gray-200 rounded animate-pulse mt-2" />
        ) : (
          <p className="text-2xl font-bold text-neutral-900 mt-1">{value}</p>
        )}
        {change && !loading && (
          <p className="text-sm text-green-600 mt-1">{change}</p>
        )}
      </div>
      <div className="w-12 h-12 bg-sage/10 rounded-xl flex items-center justify-center">
        {icon}
      </div>
    </div>
  </div>
);

const EnhancedDashboard: React.FC = () => {
  const { user } = useAuth();
  const [refreshKey, setRefreshKey] = useState(0);

  // Fetch dashboard stats
  const {
    data: stats,
    loading: loadingStats,
    error: statsError,
    execute: fetchStats,
    retry: retryStats
  } = useApi(
    async (): Promise<DashboardStats> => {
      if (!user?.id) throw new Error('User not authenticated');
      
      // Fetch multiple data sources in parallel
      const [postsResult, accountsResult] = await Promise.all([
        apiServices.posts.getPosts(user.id),
        apiServices.socialAccounts.getConnectedAccounts(user.id)
      ]);

      const posts = postsResult.data || [];
      const accounts = accountsResult.data || [];

      return {
        totalPosts: posts.length,
        totalEngagement: posts.reduce((sum, post) => 
          sum + (post.analytics?.likes || 0) + (post.analytics?.comments || 0), 0
        ),
        activeAccounts: accounts.filter(acc => acc.isConnected).length,
        scheduledPosts: posts.filter(post => post.status === 'scheduled').length
      };
    },
    {
      immediate: !!user?.id,
      onError: (error) => {
        console.error('Failed to fetch dashboard stats:', error);
      }
    }
  );

  // Fetch recent activity
  const {
    data: recentActivity,
    loading: loadingActivity,
    error: activityError,
    execute: fetchActivity
  } = useApi(
    async () => {
      if (!user?.id) throw new Error('User not authenticated');
      return apiServices.collaboration.getActivity(user.id, 5);
    },
    {
      immediate: !!user?.id
    }
  );

  // Content pillars hook
  const {
    contentPillars,
    loading: loadingPillars,
    error: pillarsError,
    refreshPillars
  } = useContentPillars();

  // Refresh all data
  const handleRefreshAll = async () => {
    setRefreshKey(prev => prev + 1);
    await Promise.all([
      fetchStats(),
      fetchActivity(),
      refreshPillars()
    ]);
  };

  const isLoading = loadingStats || loadingActivity || loadingPillars;
  const hasErrors = statsError || activityError || pillarsError;

  return (
    <EnhancedErrorBoundary level="section">
      <div className="space-y-8 p-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-neutral-900">
              Welcome back, {user?.user_metadata?.full_name || 'there'}!
            </h1>
            <p className="text-neutral-600 mt-1">
              Here's what's happening with your social media content.
            </p>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={handleRefreshAll}
              disabled={isLoading}
              className="inline-flex items-center space-x-2 px-4 py-2 bg-neutral-100 text-neutral-700 rounded-xl font-medium hover:bg-neutral-200 transition-colors disabled:opacity-50"
              aria-label="Refresh dashboard data"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Error Banner */}
        {hasErrors && (
          <ErrorMessage
            title="Dashboard Loading Issues"
            message="Some sections couldn't load properly. You can still use the dashboard, but some data might be missing."
            onRetry={handleRefreshAll}
            retryText="Retry All"
            className="mb-6"
          />
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Total Posts"
            value={stats?.totalPosts || 0}
            change="+12% from last month"
            icon={<MessageSquare className="w-6 h-6 text-sage" />}
            loading={loadingStats}
          />
          <StatCard
            title="Total Engagement"
            value={stats?.totalEngagement || 0}
            change="+8% from last month"
            icon={<TrendingUp className="w-6 h-6 text-sage" />}
            loading={loadingStats}
          />
          <StatCard
            title="Connected Accounts"
            value={stats?.activeAccounts || 0}
            icon={<Users className="w-6 h-6 text-sage" />}
            loading={loadingStats}
          />
          <StatCard
            title="Scheduled Posts"
            value={stats?.scheduledPosts || 0}
            icon={<Calendar className="w-6 h-6 text-sage" />}
            loading={loadingStats}
          />
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-8">
            {/* Quick Actions */}
            <EnhancedErrorBoundary level="component">
              <div className="bg-white rounded-2xl shadow-soft border border-neutral-100 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-neutral-900">Quick Actions</h2>
                  <PlusCircle className="w-5 h-5 text-neutral-400" />
                </div>
                <QuickActions />
              </div>
            </EnhancedErrorBoundary>

            {/* Content Pillars */}
            <EnhancedErrorBoundary level="component">
              <div className="bg-white rounded-2xl shadow-soft border border-neutral-100 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-neutral-900">Content Strategy</h2>
                  <BarChart className="w-5 h-5 text-neutral-400" />
                </div>
                <DataWrapper
                  loading={loadingPillars}
                  error={pillarsError}
                  data={contentPillars}
                  onRetry={refreshPillars}
                  loadingComponent={<SkeletonCard />}
                  emptyComponent={
                    <div className="text-center py-8">
                      <BarChart className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
                      <p className="text-neutral-600 mb-4">No content pillars yet</p>
                      <button className="bg-sage text-white px-4 py-2 rounded-xl">
                        Create Your First Pillar
                      </button>
                    </div>
                  }
                >
                  <ContentPillars />
                </DataWrapper>
              </div>
            </EnhancedErrorBoundary>
          </div>

          {/* Right Column */}
          <div className="space-y-8">
            {/* Recent Activity */}
            <EnhancedErrorBoundary level="component">
              <div className="bg-white rounded-2xl shadow-soft border border-neutral-100 p-6">
                <h2 className="text-xl font-semibold text-neutral-900 mb-6">Recent Activity</h2>
                <DataWrapper
                  loading={loadingActivity}
                  error={activityError}
                  data={recentActivity?.data}
                  onRetry={fetchActivity}
                  loadingComponent={<InlineLoading message="Loading activity..." />}
                  emptyComponent={
                    <div className="text-center py-8">
                      <AlertCircle className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
                      <p className="text-neutral-600">No recent activity</p>
                    </div>
                  }
                >
                  <RecentActivity />
                </DataWrapper>
              </div>
            </EnhancedErrorBoundary>

            {/* Upcoming Deadlines */}
            <EnhancedErrorBoundary level="component">
              <div className="bg-white rounded-2xl shadow-soft border border-neutral-100 p-6">
                <h2 className="text-xl font-semibold text-neutral-900 mb-6">Upcoming Deadlines</h2>
                <UpcomingDeadlines />
              </div>
            </EnhancedErrorBoundary>
          </div>
        </div>
      </div>
    </EnhancedErrorBoundary>
  );
};

export default EnhancedDashboard;
