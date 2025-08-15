import React, { useState } from 'react';
import { X, Plus, Calendar, Clock, Upload, Download, AlertCircle, CheckCircle } from 'lucide-react';
import { SocialAccount } from '../../types/api';
import { AyrshareUtils } from '../../lib/ayrshare';
import { supabase } from '../../integrations/supabase/client';
import LoadingSpinner from '../ui/LoadingSpinner';

interface BulkPost {
  id: string;
  content: string;
  platforms: string[];
  priority: 'low' | 'medium' | 'high';
}

interface BulkPostSchedulerProps {
  accounts: SocialAccount[];
  onClose: () => void;
  onComplete: (results: any) => void;
}

const BulkPostScheduler: React.FC<BulkPostSchedulerProps> = ({ 
  accounts, 
  onClose, 
  onComplete 
}) => {
  const [posts, setPosts] = useState<BulkPost[]>([
    { id: crypto.randomUUID(), content: '', platforms: [], priority: 'medium' }
  ]);
  const [scheduling, setScheduling] = useState({
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    frequency: 'daily' as 'hourly' | 'daily' | 'weekly',
    timeSlots: ['09:00'],
    skipWeekends: false
  });
  const [batchSettings, setBatchSettings] = useState({
    delayBetweenPosts: 1000,
    maxConcurrentRequests: 3,
    stopOnFirstError: false,
    validateAll: true
  });
  const [isExecuting, setIsExecuting] = useState(false);
  const [results, setResults] = useState<any>(null);

  const addPost = () => {
    setPosts(prev => [
      ...prev,
      { id: crypto.randomUUID(), content: '', platforms: [], priority: 'medium' }
    ]);
  };

  const updatePost = (id: string, field: keyof BulkPost, value: any) => {
    setPosts(prev => prev.map(post => 
      post.id === id ? { ...post, [field]: value } : post
    ));
  };

  const removePost = (id: string) => {
    setPosts(prev => prev.filter(post => post.id !== id));
  };

  const addTimeSlot = () => {
    setScheduling(prev => ({
      ...prev,
      timeSlots: [...prev.timeSlots, '12:00']
    }));
  };

  const updateTimeSlot = (index: number, time: string) => {
    setScheduling(prev => ({
      ...prev,
      timeSlots: prev.timeSlots.map((slot, i) => i === index ? time : slot)
    }));
  };

  const removeTimeSlot = (index: number) => {
    setScheduling(prev => ({
      ...prev,
      timeSlots: prev.timeSlots.filter((_, i) => i !== index)
    }));
  };

  const handlePlatformToggle = (postId: string, platform: string) => {
    updatePost(
      postId,
      'platforms',
      posts.find(p => p.id === postId)?.platforms.includes(platform)
        ? posts.find(p => p.id === postId)?.platforms.filter(p => p !== platform)
        : [...(posts.find(p => p.id === postId)?.platforms || []), platform]
    );
  };

  const importFromCSV = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const lines = text.split('\n');
      const headers = lines[0].split(',');
      
      const importedPosts: BulkPost[] = lines.slice(1)
        .filter(line => line.trim())
        .map((line, index) => {
          const values = line.split(',');
          return {
            id: crypto.randomUUID(),
            content: values[headers.indexOf('content')] || '',
            platforms: (values[headers.indexOf('platforms')] || '').split(';').filter(Boolean),
            priority: (values[headers.indexOf('priority')] || 'medium') as 'low' | 'medium' | 'high'
          };
        });

      setPosts(importedPosts);
    };
    reader.readAsText(file);
  };

  const exportToCSV = () => {
    const headers = ['content', 'platforms', 'priority'];
    const csvContent = [
      headers.join(','),
      ...posts.map(post => [
        `"${post.content.replace(/"/g, '""')}"`,
        post.platforms.join(';'),
        post.priority
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bulk-posts.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const validatePosts = (): { valid: boolean; errors: string[] } => {
    const errors: string[] = [];

    posts.forEach((post, index) => {
      if (!post.content.trim()) {
        errors.push(`Post ${index + 1}: Content is required`);
      }
      if (post.platforms.length === 0) {
        errors.push(`Post ${index + 1}: At least one platform must be selected`);
      }
    });

    if (posts.length === 0) {
      errors.push('At least one post is required');
    }

    if (posts.length > 50) {
      errors.push('Maximum 50 posts allowed per batch');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  };

  const executeBulkOperation = async () => {
    const validation = validatePosts();
    if (!validation.valid) {
      alert(`Validation failed:\n${validation.errors.join('\n')}`);
      return;
    }

    setIsExecuting(true);

    try {
      const bulkOperation = {
        posts: posts.map(post => ({
          post: post.content,
          platforms: post.platforms,
          priority: post.priority
        })),
        scheduling,
        batchSettings
      };

      const { data, error } = await supabase.functions.invoke('ayrshare-bulk', {
        body: bulkOperation
      });

      if (error) {
        throw new Error(error.message);
      }

      setResults(data);
      onComplete(data);
    } catch (error) {
      console.error('Bulk operation failed:', error);
      alert(`Bulk operation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsExecuting(false);
    }
  };

  const getPlatformColors = (platform: string) => AyrshareUtils.getPlatformColors(platform);
  const getPlatformIcon = (platform: string) => AyrshareUtils.getPlatformIcon(platform);

  if (results) {
    return (
      <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl w-full max-w-4xl shadow-xl border border-neutral-200 max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between p-6 border-b border-neutral-200">
            <h2 className="text-xl font-semibold text-neutral-900">Bulk Operation Results</h2>
            <button onClick={onClose} className="p-2 hover:bg-neutral-100 rounded-lg">
              <X className="w-5 h-5 text-neutral-500" />
            </button>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-green-50 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-green-600">{results.successful}</div>
                <div className="text-sm text-green-700">Successful</div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-red-600">{results.failed}</div>
                <div className="text-sm text-red-700">Failed</div>
              </div>
              <div className="bg-blue-50 p-4 rounded-lg text-center">
                <div className="text-2xl font-bold text-blue-600">{results.totalPosts}</div>
                <div className="text-sm text-blue-700">Total Posts</div>
              </div>
            </div>

            <div className="space-y-3 max-h-64 overflow-y-auto">
              {results.results.map((result: any, index: number) => (
                <div key={index} className={`p-3 rounded-lg flex items-center justify-between ${
                  result.success ? 'bg-green-50' : 'bg-red-50'
                }`}>
                  <div className="flex items-center space-x-3">
                    {result.success ? (
                      <CheckCircle className="w-5 h-5 text-green-500" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-red-500" />
                    )}
                    <span className="text-sm font-medium">Post {result.index + 1}</span>
                  </div>
                  <div className="text-sm text-neutral-600">
                    {result.success ? `ID: ${result.postId}` : result.error}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 text-center">
              <button
                onClick={onClose}
                className="px-6 py-3 bg-sage text-white rounded-xl font-medium hover:bg-sage/90"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-6xl shadow-xl border border-neutral-200 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-neutral-200">
          <h2 className="text-xl font-semibold text-neutral-900">Bulk Post Scheduler</h2>
          <button onClick={onClose} className="p-2 hover:bg-neutral-100 rounded-lg">
            <X className="w-5 h-5 text-neutral-500" />
          </button>
        </div>

        <div className="p-6">
          {/* Import/Export */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <input
                type="file"
                accept=".csv"
                onChange={importFromCSV}
                className="hidden"
                id="csv-import"
              />
              <label
                htmlFor="csv-import"
                className="px-4 py-2 border border-neutral-200 rounded-lg font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer flex items-center space-x-2"
              >
                <Upload className="w-4 h-4" />
                <span>Import CSV</span>
              </label>
              <button
                onClick={exportToCSV}
                className="px-4 py-2 border border-neutral-200 rounded-lg font-medium text-neutral-700 hover:bg-neutral-50 flex items-center space-x-2"
              >
                <Download className="w-4 h-4" />
                <span>Export CSV</span>
              </button>
            </div>
            <button
              onClick={addPost}
              className="px-4 py-2 bg-sage text-white rounded-lg font-medium hover:bg-sage/90 flex items-center space-x-2"
            >
              <Plus className="w-4 h-4" />
              <span>Add Post</span>
            </button>
          </div>

          {/* Posts List */}
          <div className="space-y-4 mb-6 max-h-64 overflow-y-auto">
            {posts.map((post, index) => (
              <div key={post.id} className="p-4 border border-neutral-200 rounded-lg">
                <div className="flex items-start justify-between mb-3">
                  <h4 className="font-medium text-neutral-900">Post {index + 1}</h4>
                  <div className="flex items-center space-x-2">
                    <select
                      value={post.priority}
                      onChange={(e) => updatePost(post.id, 'priority', e.target.value)}
                      className="text-sm px-2 py-1 border border-neutral-200 rounded"
                    >
                      <option value="low">Low Priority</option>
                      <option value="medium">Medium Priority</option>
                      <option value="high">High Priority</option>
                    </select>
                    <button
                      onClick={() => removePost(post.id)}
                      className="p-1 text-red-500 hover:bg-red-50 rounded"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <textarea
                  value={post.content}
                  onChange={(e) => updatePost(post.id, 'content', e.target.value)}
                  placeholder="Post content..."
                  rows={3}
                  className="w-full mb-3 px-3 py-2 border border-neutral-200 rounded-lg focus:ring-2 focus:ring-sage/20 focus:border-sage resize-none"
                />

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                  {accounts.map((account) => {
                    const colors = getPlatformColors(account.platform);
                    const isSelected = post.platforms.includes(account.platform);
                    return (
                      <button
                        key={account.id}
                        type="button"
                        onClick={() => handlePlatformToggle(post.id, account.platform)}
                        className={`p-2 border rounded-lg transition-all duration-200 text-xs ${
                          isSelected
                            ? `${colors.border} ${colors.bg} border-opacity-100`
                            : 'border-neutral-200 hover:border-neutral-300'
                        }`}
                      >
                        <div className="flex items-center space-x-1">
                          <span>{getPlatformIcon(account.platform)}</span>
                          <span className="capitalize">{account.platform}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Scheduling Options */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <div className="p-4 border border-neutral-200 rounded-lg">
              <h3 className="font-medium text-neutral-900 mb-3">Scheduling</h3>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm text-neutral-700 mb-1">Start Date</label>
                    <input
                      type="date"
                      value={scheduling.startDate}
                      onChange={(e) => setScheduling(prev => ({ ...prev, startDate: e.target.value }))}
                      className="w-full px-3 py-2 border border-neutral-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-neutral-700 mb-1">End Date</label>
                    <input
                      type="date"
                      value={scheduling.endDate}
                      onChange={(e) => setScheduling(prev => ({ ...prev, endDate: e.target.value }))}
                      className="w-full px-3 py-2 border border-neutral-200 rounded-lg"
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm text-neutral-700 mb-1">Frequency</label>
                  <select
                    value={scheduling.frequency}
                    onChange={(e) => setScheduling(prev => ({ ...prev, frequency: e.target.value as any }))}
                    className="w-full px-3 py-2 border border-neutral-200 rounded-lg"
                  >
                    <option value="hourly">Hourly</option>
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm text-neutral-700">Time Slots</label>
                    <button
                      type="button"
                      onClick={addTimeSlot}
                      className="text-sm text-sage hover:text-sage/80"
                    >
                      Add Slot
                    </button>
                  </div>
                  <div className="space-y-2">
                    {scheduling.timeSlots.map((slot, index) => (
                      <div key={index} className="flex items-center space-x-2">
                        <input
                          type="time"
                          value={slot}
                          onChange={(e) => updateTimeSlot(index, e.target.value)}
                          className="px-3 py-2 border border-neutral-200 rounded-lg"
                        />
                        {scheduling.timeSlots.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeTimeSlot(index)}
                            className="p-1 text-red-500 hover:bg-red-50 rounded"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={scheduling.skipWeekends}
                    onChange={(e) => setScheduling(prev => ({ ...prev, skipWeekends: e.target.checked }))}
                    className="rounded border-neutral-300 text-sage focus:ring-sage/20"
                  />
                  <span className="text-sm text-neutral-700">Skip weekends</span>
                </label>
              </div>
            </div>

            <div className="p-4 border border-neutral-200 rounded-lg">
              <h3 className="font-medium text-neutral-900 mb-3">Batch Settings</h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm text-neutral-700 mb-1">
                    Delay Between Posts (ms)
                  </label>
                  <input
                    type="number"
                    value={batchSettings.delayBetweenPosts}
                    onChange={(e) => setBatchSettings(prev => ({ ...prev, delayBetweenPosts: parseInt(e.target.value) }))}
                    className="w-full px-3 py-2 border border-neutral-200 rounded-lg"
                    min="500"
                    max="10000"
                  />
                </div>

                <div>
                  <label className="block text-sm text-neutral-700 mb-1">
                    Max Concurrent Requests
                  </label>
                  <input
                    type="number"
                    value={batchSettings.maxConcurrentRequests}
                    onChange={(e) => setBatchSettings(prev => ({ ...prev, maxConcurrentRequests: parseInt(e.target.value) }))}
                    className="w-full px-3 py-2 border border-neutral-200 rounded-lg"
                    min="1"
                    max="10"
                  />
                </div>

                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={batchSettings.stopOnFirstError}
                    onChange={(e) => setBatchSettings(prev => ({ ...prev, stopOnFirstError: e.target.checked }))}
                    className="rounded border-neutral-300 text-sage focus:ring-sage/20"
                  />
                  <span className="text-sm text-neutral-700">Stop on first error</span>
                </label>

                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={batchSettings.validateAll}
                    onChange={(e) => setBatchSettings(prev => ({ ...prev, validateAll: e.target.checked }))}
                    className="rounded border-neutral-300 text-sage focus:ring-sage/20"
                  />
                  <span className="text-sm text-neutral-700">Validate all posts</span>
                </label>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end space-x-3">
            <button
              onClick={onClose}
              className="px-6 py-3 border border-neutral-200 rounded-xl font-medium text-neutral-700 hover:bg-neutral-50"
            >
              Cancel
            </button>
            <button
              onClick={executeBulkOperation}
              disabled={isExecuting || posts.length === 0}
              className="px-6 py-3 bg-sage text-white rounded-xl font-medium hover:bg-sage/90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
            >
              {isExecuting ? (
                <LoadingSpinner size="sm" />
              ) : (
                <>
                  <Calendar className="w-4 h-4" />
                  <span>Schedule {posts.length} Posts</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BulkPostScheduler;
