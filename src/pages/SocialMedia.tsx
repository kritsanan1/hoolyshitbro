import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Plus, Settings, Zap, Calendar, BarChart3, FileText } from 'lucide-react';
import { SocialAccount, Post, PostAuthor } from '../types/api';
import ErrorBoundary from '../components/ui/ErrorBoundary';
import ErrorMessage from '../components/ui/ErrorMessage';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { CardSkeleton } from '../components/ui/SkeletonLoader';
import SocialAccountCard from '../components/social/SocialAccountCard';
import EnhancedPostComposer from '../components/social/EnhancedPostComposer';
import BulkPostScheduler from '../components/social/BulkPostScheduler';
import RecentPosts from '../components/social/RecentPosts';
import PostingQueue from '../components/social/PostingQueue';
import { supabase } from '../integrations/supabase/client';
import { useAuth } from '../contexts/AuthContext';

const SocialMedia = () => {
  const { profile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const newPostContent = location.state?.newPostContent || '';

  const [showComposer, setShowComposer] = useState(!!newPostContent);
  const [showBulkScheduler, setShowBulkScheduler] = useState(false);

  const [accounts, setAccounts] = useState<SocialAccount[] | null>(null);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [accountsError, setAccountsError] = useState<string | null>(null);

  const [recentPosts, setRecentPosts] = useState<Post[] | null>(null);
  const [queuedPosts, setQueuedPosts] = useState<Post[] | null>(null);
  const [postsLoading, setPostsLoading] = useState(true);
  const [postsError, setPostsError] = useState<string | null>(null);

  const [creatingPost, setCreatingPost] = useState(false);

  const mapAyrshareProfileToAccount = (ayrshareProfile: any): SocialAccount => ({
    id: ayrshareProfile.profileKey,
    platform: ayrshareProfile.socialNetwork.toLowerCase(),
    username: ayrshareProfile.title,
    isConnected: true,
    followers: ayrshareProfile.followers || 0,
  });

  const mapAyrshareHistoryToPost = (historyItem: any, author: PostAuthor): Post => {
    let status: Post['status'] = 'draft';
    if (historyItem.status === 'success') status = 'published';
    if (historyItem.status === 'scheduled') status = 'scheduled';
    if (historyItem.status === 'error') status = 'failed';

    return {
      id: historyItem.id,
      content: historyItem.post,
      platforms: historyItem.platforms,
      status: status,
      author: author,
      scheduledDate: historyItem.scheduleDate,
      publishedDate: historyItem.publishedDate,
      createdAt: historyItem.createdDate,
      analytics: {
        views: historyItem.clicks || 0, // Using clicks as views for now
        likes: 0,
        comments: 0,
        shares: 0,
      },
    };
  };

  const fetchAllData = async () => {
    if (!profile) return;

    setAccountsLoading(true);
    setPostsLoading(true);
    setAccountsError(null);
    setPostsError(null);

    // Fetch accounts
    const { data: accountsData, error: accountsErrorData } = await supabase.functions.invoke('ayrshare-accounts');
    if (accountsErrorData || !accountsData.profiles) {
      setAccountsError('Failed to load social accounts. Please ensure your Ayrshare API key is set correctly.');
    } else {
      const mappedAccounts = accountsData.profiles.map(mapAyrshareProfileToAccount);
      setAccounts(mappedAccounts);
    }
    setAccountsLoading(false);

    // Fetch posts
    const { data: historyData, error: historyErrorData } = await supabase.functions.invoke('ayrshare-history');
    if (historyErrorData || !historyData.history) {
      setPostsError('Failed to load posts. Please ensure your Ayrshare API key is set correctly.');
    } else {
      const author = { 
        name: `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || 'User',
        avatarUrl: profile.avatar_url || undefined,
      };
      const allPosts: Post[] = historyData.history.map((p: any) => mapAyrshareHistoryToPost(p, author));
      
      const recent = allPosts.filter(p => p.status === 'published' || p.status === 'failed').sort((a, b) => new Date(b.publishedDate!).getTime() - new Date(a.publishedDate!).getTime());
      const queued = allPosts.filter(p => p.status === 'scheduled').sort((a, b) => new Date(a.scheduledDate!).getTime() - new Date(b.scheduledDate!).getTime());

      setRecentPosts(recent);
      setQueuedPosts(queued);
    }
    setPostsLoading(false);
  };

  useEffect(() => {
    fetchAllData();
  }, [profile]);

  const handleCreatePost = async (postData: any) => {
    setCreatingPost(true);
    const { error } = await supabase.functions.invoke('ayrshare-post', {
      body: postData,
    });

    if (error) {
      alert('Failed to create post. Please try again.');
    } else {
      setShowComposer(false);
      await fetchAllData();
    }
    setCreatingPost(false);
  };

  const handleCloseComposer = () => {
    setShowComposer(false);
    if (location.state?.newPostContent) {
      navigate(location.pathname, { replace: true, state: {} });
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
              onClick={() => setShowBulkScheduler(true)}
              className="px-3 sm:px-4 py-2 border border-neutral-200 rounded-xl font-medium text-neutral-700 hover:bg-neutral-50 transition-colors duration-200 flex items-center space-x-2 text-sm sm:text-base"
            >
              <FileText className="w-4 h-4" />
              <span className="hidden sm:inline">Bulk</span>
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
                  {postsLoading ? <LoadingSpinner size="sm" /> : queuedPosts?.length || 0}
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
              onRetry={fetchAllData}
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
                  onRefresh={fetchAllData}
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
              onRefresh={fetchAllData}
            />
          </div>
          
          <div className="space-y-6 lg:space-y-8">
            <PostingQueue 
              posts={queuedPosts}
              loading={postsLoading}
              error={postsError}
              onRefresh={fetchAllData}
            />
          </div>
        </div>

        {/* Enhanced Post Composer Modal */}
        {showComposer && (
          <EnhancedPostComposer
            accounts={connectedAccounts}
            onClose={handleCloseComposer}
            onSubmit={handleCreatePost}
            loading={creatingPost}
            initialContent={newPostContent}
          />
        )}

        {/* Bulk Post Scheduler Modal */}
        {showBulkScheduler && (
          <BulkPostScheduler
            accounts={connectedAccounts}
            onClose={() => setShowBulkScheduler(false)}
            onComplete={(results) => {
              console.log('Bulk operation completed:', results);
              setShowBulkScheduler(false);
              fetchAllData(); // Refresh data after bulk operation
            }}
          />
        )}
      </div>
    </ErrorBoundary>
  );
};

export default SocialMedia;
