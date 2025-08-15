import React, { useState, useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';
import { ContentPillar } from '../../types/api';

interface ContentPillarModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (pillar: Omit<ContentPillar, 'id' | 'user_id' | 'created_at' | 'updated_at'>, id?: string) => Promise<void>;
  initialData?: ContentPillar | null;
  loading: boolean;
}

const ContentPillarModal: React.FC<ContentPillarModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  loading,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [targetPercentage, setTargetPercentage] = useState<number | ''>('');
  const [contentTypes, setContentTypes] = useState<string[]>([]);
  const [kpis, setKpis] = useState<string[]>([]);
  const [color, setColor] = useState('#7D9A89'); // Default to sage

  useEffect(() => {
    if (initialData) {
      setName(initialData.name);
      setDescription(initialData.description || '');
      setTargetPercentage(initialData.target_percentage || '');
      setContentTypes(initialData.content_types || []);
      setKpis(initialData.kpis || []);
      setColor(initialData.color || '#7D9A89');
    } else {
      // Reset form when opening for new pillar
      setName('');
      setDescription('');
      setTargetPercentage('');
      setContentTypes([]);
      setKpis([]);
      setColor('#7D9A89');
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      alert('Pillar name is required.');
      return;
    }

    const pillarData: Omit<ContentPillar, 'id' | 'user_id' | 'created_at' | 'updated_at'> = {
      name: name.trim(),
      description: description.trim() || null,
      target_percentage: targetPercentage === '' ? null : Number(targetPercentage),
      content_types: contentTypes.length > 0 ? contentTypes : null,
      kpis: kpis.length > 0 ? kpis : null,
      color: color,
    };

    try {
      await onSubmit(pillarData, initialData?.id);
      onClose();
    } catch (err) {
      // Error handled by the hook, just prevent modal close on failure
      console.error("Submission failed in modal:", err);
    }
  };

  const handleContentTypeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setContentTypes(value.split(',').map(item => item.trim()).filter(item => item !== ''));
  };

  const handleKpiChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setKpis(value.split(',').map(item => item.trim()).filter(item => item !== ''));
  };

  const colorOptions = [
    { name: 'Sage', value: '#7D9A89', tailwind: 'bg-sage' },
    { name: 'Warm Blue', value: '#5B84B1', tailwind: 'bg-warm-blue' },
    { name: 'Dusty Purple', value: '#8A6F9D', tailwind: 'bg-dusty-purple' },
    { name: 'Warm Amber', value: '#E0A800', tailwind: 'bg-warm-amber' },
    { name: 'Muted Rose', value: '#C87979', tailwind: 'bg-muted-rose' },
    { name: 'Soft Emerald', value: '#6B9E7D', tailwind: 'bg-soft-emerald' },
  ];

  return (
    <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl p-4 sm:p-6 w-full max-w-2xl shadow-xl border border-neutral-200 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg sm:text-xl font-semibold text-neutral-900">
            {initialData ? 'Edit Content Pillar' : 'Create New Content Pillar'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-neutral-100 rounded-lg transition-colors duration-200"
          >
            <X className="w-5 h-5 text-neutral-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-neutral-700 mb-2">
              Pillar Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Thought Leadership"
              className="w-full px-4 py-3 border border-neutral-200 rounded-xl focus:ring-2 focus:ring-sage/20 focus:border-sage transition-all duration-200"
              required
            />
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-neutral-700 mb-2">
              Description
            </label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly describe this content pillar's focus."
              rows={3}
              className="w-full px-4 py-3 border border-neutral-200 rounded-xl focus:ring-2 focus:ring-sage/20 focus:border-sage transition-all duration-200 resize-none"
            />
          </div>

          <div>
            <label htmlFor="targetPercentage" className="block text-sm font-medium text-neutral-700 mb-2">
              Target Content Distribution Percentage (Optional)
            </label>
            <input
              type="number"
              id="targetPercentage"
              value={targetPercentage}
              onChange={(e) => setTargetPercentage(e.target.value === '' ? '' : Number(e.target.value))}
              placeholder="e.g., 30"
              min="0"
              max="100"
              className="w-full px-4 py-3 border border-neutral-200 rounded-xl focus:ring-2 focus:ring-sage/20 focus:border-sage transition-all duration-200"
            />
          </div>

          <div>
            <label htmlFor="contentTypes" className="block text-sm font-medium text-neutral-700 mb-2">
              Associated Content Types (Comma-separated)
            </label>
            <input
              type="text"
              id="contentTypes"
              value={contentTypes.join(', ')}
              onChange={handleContentTypeChange}
              placeholder="e.g., Blog Posts, Webinars, Case Studies"
              className="w-full px-4 py-3 border border-neutral-200 rounded-xl focus:ring-2 focus:ring-sage/20 focus:border-sage transition-all duration-200"
            />
          </div>

          <div>
            <label htmlFor="kpis" className="block text-sm font-medium text-neutral-700 mb-2">
              Key Performance Indicators (Comma-separated)
            </label>
            <input
              type="text"
              id="kpis"
              value={kpis.join(', ')}
              onChange={handleKpiChange}
              placeholder="e.g., Brand Awareness, Lead Generation, Engagement Rate"
              className="w-full px-4 py-3 border border-neutral-200 rounded-xl focus:ring-2 focus:ring-sage/20 focus:border-sage transition-all duration-200"
            />
          </div>

          <div>
            <label htmlFor="color" className="block text-sm font-medium text-neutral-700 mb-2">
              Pillar Color
            </label>
            <div className="flex flex-wrap gap-2">
              {colorOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`w-8 h-8 rounded-full border-2 ${option.tailwind} ${
                    color === option.value ? 'border-neutral-900 ring-2 ring-offset-2 ring-sage' : 'border-transparent'
                  }`}
                  onClick={() => setColor(option.value)}
                  title={option.name}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-end space-y-3 sm:space-y-0 sm:space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-6 py-3 border border-neutral-200 rounded-xl font-medium text-neutral-700 hover:bg-neutral-50 transition-colors duration-200"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="w-full sm:w-auto bg-sage text-white px-6 py-3 rounded-xl font-medium hover:bg-sage/90 transition-colors duration-200 flex items-center justify-center space-x-2 shadow-soft disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>{initialData ? 'Update Pillar' : 'Create Pillar'}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ContentPillarModal;