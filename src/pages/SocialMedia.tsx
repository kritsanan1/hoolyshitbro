import React, { useState } from 'react';
import { Plus, Settings, Zap, Calendar, BarChart3 } from 'lucide-react';
import { useApi, useApiMutation } from '../hooks/useApi';
import { SocialAccount, Post } from '../types/api';
import ErrorBoundary from '../components/ui/ErrorBoundary';
import ErrorMessage from '../components/ui/ErrorMessage';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { CardSkeleton, ListSkeleton } from '../components/ui/SkeletonLoader';
import SocialAccountCard from '../components/social/SocialAccountCard';
import PostComposer from '../components/social/PostComposer';
import RecentPosts from '../components/social/RecentPosts';
import PostingQueue from '../components/social/PostingQueue';

const SocialMedia = () => {
  const [showComposer, setShowComposer] = useState(false);
  
  // API hooks for data fetching
  const { 
    data: accounts, 
    loading: accountsLoading, 
    error: accountsError, 
    refetch: refetchAccounts 
  } = useApi<SocialAccount[]>('/social/accounts');
  
  const { 
    data: recentPosts, 
    loading: postsLoading, 
    error: postsError, 
    refetch: refetchPosts 
  } = useApi<Post[]>('/social/posts/recent');
  
  const { 
    data: queuedPosts, 
    loading: queueLoading, 
    error: queueError, 
    refetch: refetchQueue 
  } = useApi<Post[]>('/social/posts/queue');

  const { mutate: createPost, loading: creatingPost } = useApiMutation<Post>();

  const handleCreatePost = async (postData: any) => {
    const result = await createPost('/social/posts', postData);
    if (result?.success) {
      setShowComposer(false);
      refetchPosts();
      refetchQueue();
    }
  };

  const connectedAccounts = accounts?.filter(account => account.isConnected) || [];
  const totalFollowers = connectedAccounts.reduce((sum, account) => sum + (account.followers || 0), 0);

  return (
    <ErrorBoundary>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 sm:mb-8 gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-neutral-900 mb-2">Social Media Management</h1>
            <p className="text-sm sm:text-base text-neutral-600">Manage your social media presence across all platforms</p>
          </div>
          
          <div className="flex items-center space-x-2 sm:space-x-3 w-full sm:w-auto">
            <button className="px-3 sm:px-4 py-2 border border-neutral-200 rounded-xl font-medium text-neutral-700 hover:bg-neutral-50 transition-colors duration-200 flex items-center space-x-2 text-sm sm:text-base">
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">Settings</span>
            </button>
            <button 
              onClick={() => setShowComposer(true)}
              className="bg-sage text-white px-4 sm:px-6 py-2 sm:py-3 rounded-xl font-medium hover:bg-sage/90 transition-colors duration-200 flex items-center space-x-2 shadow-soft text-sm sm:text-base"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Create Post</span>
              <span className="sm:hidden">New</span>
            </button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
          <div className="bg-white rounded-xl p-4 sm:p-6 shadow-soft border border-neutral-100">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-sage/10 rounded-xl flex items-center justify-center">
                <Zap className="w-5 h-5 text-sage" />
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-bold text-neutral-900">
                  {accountsLoading ? <LoadingSpinner size="sm" /> : connectedAccounts.length}
                </div>
                <div className="text-xs sm:text-sm text-neutral-600">Connected Accounts</div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 sm:p-6 shadow-soft border border-neutral-100">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-warm-blue/10 rounded-xl flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-warm-blue" />
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-bold text-neutral-900">
                  {accountsLoading ? <LoadingSpinner size="sm" /> : `${Math.round(totalFollowers / 1000)}K`}
                </div>
                <div className="text-xs sm:text-sm text-neutral-600">Total Followers</div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 sm:p-6 shadow-soft border border-neutral-100">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-dusty-purple/10 rounded-xl flex items-center justify-center">
                <Calendar className="w-5 h-5 text-dusty-purple" />
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-bold text-neutral-900">
                  {queueLoading ? <LoadingSpinner size="sm" /> : queuedPosts?.length || 0}
                </div>
                <div className="text-xs sm:text-sm text-neutral-600">Scheduled Posts</div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 sm:p-6 shadow-soft border border-neutral-100">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-soft-emerald/10 rounded-xl flex items-center justify-center">
                <Zap className="w-5 h-5 text-soft-emerald" />
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-bold text-neutral-900">
                  {postsLoading ? <LoadingSpinner size="sm" /> : recentPosts?.length || 0}
                </div>
                <div className="text-xs sm:text-sm text-neutral-600">Recent Posts</div>
              </div>
            </div>
          </div>
        </div>

        {/* Connected Accounts */}
        <div className="mb-6 sm:mb-8">
          <h2 className="text-lg sm:text-xl font-semibold text-neutral-900 mb-4 sm:mb-6">Connected Accounts</h2>
          
          {accountsError && (
            <ErrorMessage 
              message={accountsError} 
              onRetry={refetchAccounts}
              className="mb-6"
            />
          )}
          
          {accountsLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
              {Array.from({ length: 4 }, (_, index) => (
                <CardSkeleton key={index} />
              ))}
            </div>
          ) : accounts && accounts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
              {accounts.map((account) => (
                <SocialAccountCard 
                  key={account.id} 
                  account={account}
                  onRefresh={refetchAccounts}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-white rounded-2xl border border-neutral-200">
              <p className="text-neutral-600 mb-4">No social media accounts connected yet.</p>
              <button className="bg-sage text-white px-6 py-3 rounded-xl font-medium hover:bg-sage/90 transition-colors duration-200">
                Connect Account
              </button>
            </div>
          )}
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          <div className="lg:col-span-2 space-y-6 lg:space-y-8">
            <RecentPosts 
              posts={recentPosts}
              loading={postsLoading}
              error={postsError}
              onRefresh={refetchPosts}
            />
          </div>
          
          <div className="space-y-6 lg:space-y-8">
            <PostingQueue 
              posts={queuedPosts}
              loading={queueLoading}
              error={queueError}
              onRefresh={refetchQueue}
            />
          </div>
        </div>

        {/* Post Composer Modal */}
        {showComposer && (
          <PostComposer
            accounts={connectedAccounts}
            onClose={() => setShowComposer(false)}
            onSubmit={handleCreatePost}
            loading={creatingPost}
          />
        )}
      </div>
    </ErrorBoundary>
  );
};

export default SocialMedia;