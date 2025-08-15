import React, { useState, useCallback, useEffect } from 'react';
import { X, Image, Calendar, Send, Upload, AlertCircle, CheckCircle, Info, Trash2 } from 'lucide-react';
import { SocialAccount } from '../../types/api';
import { AyrshareUtils, PLATFORM_CONFIGS } from '../../lib/ayrshare';
import { supabase } from '../../integrations/supabase/client';
import LoadingSpinner from '../ui/LoadingSpinner';
import { useDropzone } from 'react-dropzone';

interface PostComposerProps {
  accounts: SocialAccount[];
  onClose: () => void;
  onSubmit: (postData: any) => Promise<void>;
  loading: boolean;
  initialContent?: string;
}

interface MediaFile {
  id: string;
  file: File;
  url?: string;
  uploading: boolean;
  uploaded: boolean;
  error?: string;
  platforms?: string[];
  validationResults?: any;
}

interface PlatformValidation {
  platform: string;
  characterCount: number;
  characterLimit: number;
  mediaCount: number;
  mediaLimit: number;
  isValid: boolean;
  warnings: string[];
  errors: string[];
}

const EnhancedPostComposer: React.FC<PostComposerProps> = ({ 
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
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [platformValidations, setPlatformValidations] = useState<PlatformValidation[]>([]);
  const [showAdvanced, setShowAdvanced] = useState(false);
  
  // Advanced options
  const [shortenLinks, setShortenLinks] = useState(true);
  const [twitterAutoThread, setTwitterAutoThread] = useState(false);
  const [instagramStory, setInstagramStory] = useState(false);
  const [youTubeTitle, setYouTubeTitle] = useState('');
  const [youTubeDescription, setYouTubeDescription] = useState('');
  const [linkedInTitle, setLinkedInTitle] = useState('');

  // Validate content for all selected platforms
  const validateContent = useCallback(() => {
    const validations: PlatformValidation[] = selectedPlatforms.map(platform => {
      const config = PLATFORM_CONFIGS[platform as keyof typeof PLATFORM_CONFIGS];
      const characterCount = content.length;
      const mediaCount = mediaFiles.filter(f => f.uploaded).length;
      
      const warnings: string[] = [];
      const errors: string[] = [];

      // Character limit validation
      if (config?.characterLimit && characterCount > config.characterLimit) {
        errors.push(`Exceeds ${config.characterLimit} character limit`);
      } else if (config?.characterLimit && characterCount > config.characterLimit * 0.8) {
        warnings.push(`Close to character limit (${characterCount}/${config.characterLimit})`);
      }

      // Media validation
      if (config?.mediaLimit && mediaCount > config.mediaLimit) {
        errors.push(`Too many media files (max: ${config.mediaLimit})`);
      }

      // Platform-specific validations
      if (platform === 'youtube') {
        if (mediaCount === 0) {
          errors.push('YouTube posts require video content');
        }
        if (!youTubeTitle.trim()) {
          errors.push('YouTube title is required');
        }
        if (youTubeTitle.length > 100) {
          errors.push('YouTube title exceeds 100 characters');
        }
      }

      if (platform === 'tiktok') {
        if (mediaCount === 0) {
          errors.push('TikTok posts require video content');
        }
      }

      // Hashtag optimization warnings
      const hashtagCount = (content.match(/#\w+/g) || []).length;
      if (platform === 'instagram' && hashtagCount > 30) {
        warnings.push('Instagram performs better with 30 or fewer hashtags');
      } else if (platform === 'linkedin' && hashtagCount > 5) {
        warnings.push('LinkedIn performs better with 5 or fewer hashtags');
      } else if (platform === 'twitter' && hashtagCount > 2) {
        warnings.push('Twitter performs better with 2 or fewer hashtags');
      }

      return {
        platform,
        characterCount,
        characterLimit: config?.characterLimit || 0,
        mediaCount,
        mediaLimit: config?.mediaLimit || 0,
        isValid: errors.length === 0,
        warnings,
        errors
      };
    });

    setPlatformValidations(validations);
  }, [content, selectedPlatforms, mediaFiles, youTubeTitle]);

  useEffect(() => {
    validateContent();
  }, [validateContent]);

  // Auto-suggest optimizations
  useEffect(() => {
    if (selectedPlatforms.includes('twitter') && content.length > 280) {
      setTwitterAutoThread(true);
    }
  }, [content, selectedPlatforms]);

  const handlePlatformToggle = (platform: string) => {
    setSelectedPlatforms(prev => 
      prev.includes(platform)
        ? prev.filter(p => p !== platform)
        : [...prev, platform]
    );
  };

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    setUploadingMedia(true);

    for (const file of acceptedFiles) {
      const mediaId = crypto.randomUUID();
      const newMedia: MediaFile = {
        id: mediaId,
        file,
        uploading: true,
        uploaded: false,
        platforms: selectedPlatforms
      };

      setMediaFiles(prev => [...prev, newMedia]);

      try {
        // Validate file for selected platforms
        const formData = new FormData();
        formData.append('file', file);
        formData.append('platforms', selectedPlatforms.join(','));
        formData.append('validate', 'true');

        const { data, error } = await supabase.functions.invoke('ayrshare-upload', {
          body: formData,
        });

        if (error) {
          throw new Error(error.message);
        }

        setMediaFiles(prev => prev.map(media => 
          media.id === mediaId 
            ? { 
                ...media, 
                uploading: false, 
                uploaded: true, 
                url: data.upload.url,
                validationResults: data.validation 
              }
            : media
        ));

      } catch (error) {
        console.error('Media upload failed:', error);
        setMediaFiles(prev => prev.map(media => 
          media.id === mediaId 
            ? { 
                ...media, 
                uploading: false, 
                uploaded: false, 
                error: error instanceof Error ? error.message : 'Upload failed' 
              }
            : media
        ));
      }
    }

    setUploadingMedia(false);
  }, [selectedPlatforms]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpg', '.jpeg', '.png', '.gif', '.webp'],
      'video/*': ['.mp4', '.mov', '.avi', '.wmv']
    },
    multiple: true,
    maxSize: 100 * 1024 * 1024 // 100MB
  });

  const removeMedia = (mediaId: string) => {
    setMediaFiles(prev => prev.filter(media => media.id !== mediaId));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!content.trim() || selectedPlatforms.length === 0) {
      return;
    }

    // Check if any platforms have validation errors
    const hasErrors = platformValidations.some(v => !v.isValid);
    if (hasErrors) {
      alert('Please fix validation errors before posting');
      return;
    }

    const uploadedMediaUrls = mediaFiles
      .filter(media => media.uploaded && media.url)
      .map(media => media.url!);

    const postData = {
      post: content.trim(),
      platforms: selectedPlatforms,
      scheduleDate: scheduledDate && scheduledTime 
        ? new Date(`${scheduledDate}T${scheduledTime}`).toISOString()
        : undefined,
      media_urls: uploadedMediaUrls,
      shortenLinks,
      twitterAutoThread: selectedPlatforms.includes('twitter') ? twitterAutoThread : undefined,
      instagramStory: selectedPlatforms.includes('instagram') ? instagramStory : undefined,
      youTubeTitle: selectedPlatforms.includes('youtube') ? youTubeTitle : undefined,
      youTubeDescription: selectedPlatforms.includes('youtube') ? youTubeDescription : undefined,
      linkedInTitle: selectedPlatforms.includes('linkedin') ? linkedInTitle : undefined,
    };

    await onSubmit(postData);
  };

  const getPlatformColors = (platform: string) => AyrshareUtils.getPlatformColors(platform);
  const getPlatformIcon = (platform: string) => AyrshareUtils.getPlatformIcon(platform);

  const isFormValid = content.trim() && 
                     selectedPlatforms.length > 0 && 
                     platformValidations.every(v => v.isValid) &&
                     !mediaFiles.some(m => m.uploading);

  const totalCharacterLimit = selectedPlatforms.length > 0 
    ? Math.min(...selectedPlatforms.map(p => PLATFORM_CONFIGS[p as keyof typeof PLATFORM_CONFIGS]?.characterLimit || Infinity))
    : Infinity;

  return (
    <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-4xl shadow-xl border border-neutral-200 max-h-[90vh] overflow-y-auto">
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
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-neutral-700">
                Post Content
              </label>
              <div className="text-xs text-neutral-500">
                {content.length}
                {totalCharacterLimit !== Infinity && `/${totalCharacterLimit}`} characters
              </div>
            </div>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="What's on your mind?"
              rows={6}
              className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-sage/20 focus:border-sage transition-all duration-200 resize-none ${
                totalCharacterLimit !== Infinity && content.length > totalCharacterLimit
                  ? 'border-red-300'
                  : 'border-neutral-200'
              }`}
              required
            />
            
            {/* Platform-specific validation indicators */}
            {platformValidations.length > 0 && (
              <div className="mt-3 space-y-2">
                {platformValidations.map(validation => (
                  <div key={validation.platform} className="flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-2">
                      <span className="capitalize font-medium">{validation.platform}</span>
                      {validation.isValid ? (
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-red-500" />
                      )}
                    </div>
                    <div className="text-neutral-600">
                      {validation.characterCount}/{validation.characterLimit || '∞'}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Validation errors and warnings */}
            {platformValidations.some(v => v.errors.length > 0 || v.warnings.length > 0) && (
              <div className="mt-3 space-y-2">
                {platformValidations.map(validation => (
                  <div key={validation.platform}>
                    {validation.errors.map((error, idx) => (
                      <div key={idx} className="flex items-center space-x-2 text-xs text-red-600">
                        <AlertCircle className="w-3 h-3" />
                        <span className="capitalize">{validation.platform}:</span>
                        <span>{error}</span>
                      </div>
                    ))}
                    {validation.warnings.map((warning, idx) => (
                      <div key={idx} className="flex items-center space-x-2 text-xs text-amber-600">
                        <Info className="w-3 h-3" />
                        <span className="capitalize">{validation.platform}:</span>
                        <span>{warning}</span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Platform Selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-neutral-700 mb-3">
              Select Platforms
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {accounts.map((account) => {
                const colors = getPlatformColors(account.platform);
                return (
                  <button
                    key={account.id}
                    type="button"
                    onClick={() => handlePlatformToggle(account.platform)}
                    className={`p-3 border-2 rounded-xl transition-all duration-200 ${
                      selectedPlatforms.includes(account.platform)
                        ? `${colors.border} ${colors.bg} border-opacity-100`
                        : 'border-neutral-200 hover:border-neutral-300'
                    }`}
                  >
                    <div className="flex items-center space-x-2">
                      <span className="text-lg">{getPlatformIcon(account.platform)}</span>
                      <div className="text-left">
                        <div className="text-sm font-medium text-neutral-900 capitalize">
                          {AyrshareUtils.getPlatformDisplayName(account.platform)}
                        </div>
                        <div className="text-xs text-neutral-600">
                          @{account.username}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            {selectedPlatforms.length === 0 && (
              <p className="text-sm text-red-600 mt-2">Please select at least one platform</p>
            )}
          </div>

          {/* Media Upload */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-neutral-700 mb-3">
              Media (Optional)
            </label>
            
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors duration-200 ${
                isDragActive 
                  ? 'border-sage bg-sage/5' 
                  : 'border-neutral-300 hover:border-sage hover:bg-sage/5'
              }`}
            >
              <input {...getInputProps()} />
              <Upload className="w-8 h-8 mx-auto mb-2 text-neutral-400" />
              <p className="text-sm text-neutral-600 mb-1">
                {isDragActive ? 'Drop files here' : 'Click to upload or drag and drop'}
              </p>
              <p className="text-xs text-neutral-500">
                Images (JPG, PNG, GIF) and Videos (MP4, MOV) up to 100MB
              </p>
            </div>

            {/* Uploaded Media */}
            {mediaFiles.length > 0 && (
              <div className="mt-4 space-y-2">
                {mediaFiles.map((media) => (
                  <div key={media.id} className="flex items-center justify-between p-3 bg-neutral-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-neutral-200 rounded-lg flex items-center justify-center">
                        <Image className="w-5 h-5 text-neutral-600" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-neutral-900">{media.file.name}</div>
                        <div className="text-xs text-neutral-600">
                          {Math.round(media.file.size / 1024)}KB
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {media.uploading && <LoadingSpinner size="sm" />}
                      {media.uploaded && <CheckCircle className="w-4 h-4 text-green-500" />}
                      {media.error && <AlertCircle className="w-4 h-4 text-red-500" />}
                      <button
                        type="button"
                        onClick={() => removeMedia(media.id)}
                        className="p-1 hover:bg-neutral-200 rounded"
                      >
                        <Trash2 className="w-4 h-4 text-neutral-500" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Scheduling */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-neutral-700 mb-3">
              Schedule Post (Optional)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="px-4 py-3 border border-neutral-200 rounded-xl focus:ring-2 focus:ring-sage/20 focus:border-sage transition-all duration-200"
              />
              <input
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                className="px-4 py-3 border border-neutral-200 rounded-xl focus:ring-2 focus:ring-sage/20 focus:border-sage transition-all duration-200"
              />
            </div>
          </div>

          {/* Advanced Options */}
          <div className="mb-6">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="text-sm font-medium text-sage hover:text-sage/80 transition-colors duration-200"
            >
              {showAdvanced ? 'Hide' : 'Show'} Advanced Options
            </button>

            {showAdvanced && (
              <div className="mt-4 space-y-4 p-4 bg-neutral-50 rounded-xl">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={shortenLinks}
                      onChange={(e) => setShortenLinks(e.target.checked)}
                      className="rounded border-neutral-300 text-sage focus:ring-sage/20"
                    />
                    <span className="text-sm text-neutral-700">Shorten links</span>
                  </label>

                  {selectedPlatforms.includes('twitter') && (
                    <label className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={twitterAutoThread}
                        onChange={(e) => setTwitterAutoThread(e.target.checked)}
                        className="rounded border-neutral-300 text-sage focus:ring-sage/20"
                      />
                      <span className="text-sm text-neutral-700">Twitter auto-thread</span>
                    </label>
                  )}

                  {selectedPlatforms.includes('instagram') && (
                    <label className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={instagramStory}
                        onChange={(e) => setInstagramStory(e.target.checked)}
                        className="rounded border-neutral-300 text-sage focus:ring-sage/20"
                      />
                      <span className="text-sm text-neutral-700">Post to Instagram Story</span>
                    </label>
                  )}
                </div>

                {selectedPlatforms.includes('youtube') && (
                  <div className="space-y-3">
                    <input
                      type="text"
                      placeholder="YouTube video title (required)"
                      value={youTubeTitle}
                      onChange={(e) => setYouTubeTitle(e.target.value)}
                      className="w-full px-3 py-2 border border-neutral-200 rounded-lg focus:ring-2 focus:ring-sage/20 focus:border-sage"
                      maxLength={100}
                    />
                    <textarea
                      placeholder="YouTube video description"
                      value={youTubeDescription}
                      onChange={(e) => setYouTubeDescription(e.target.value)}
                      rows={3}
                      className="w-full px-3 py-2 border border-neutral-200 rounded-lg focus:ring-2 focus:ring-sage/20 focus:border-sage resize-none"
                      maxLength={5000}
                    />
                  </div>
                )}

                {selectedPlatforms.includes('linkedin') && (
                  <input
                    type="text"
                    placeholder="LinkedIn post title (optional)"
                    value={linkedInTitle}
                    onChange={(e) => setLinkedInTitle(e.target.value)}
                    className="w-full px-3 py-2 border border-neutral-200 rounded-lg focus:ring-2 focus:ring-sage/20 focus:border-sage"
                  />
                )}
              </div>
            )}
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
              disabled={loading || !isFormValid}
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

export default EnhancedPostComposer;
