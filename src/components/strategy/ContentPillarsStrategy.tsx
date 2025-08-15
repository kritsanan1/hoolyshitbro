import { Target, TrendingUp, Users, Lightbulb, Plus, Edit, Trash } from 'lucide-react';
import { useState } from 'react';
import { useContentPillars } from '../../hooks/useContentPillars';
import ContentPillarModal from './ContentPillarModal';
import { ContentPillar } from '../../types/api';
import LoadingSpinner from '../ui/LoadingSpinner';
import ErrorMessage from '../ui/ErrorMessage';

const ContentPillarsStrategy = () => {
  const { pillars, loading, error, addPillar, updatePillar, deletePillar, refreshPillars } = useContentPillars();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPillar, setEditingPillar] = useState<ContentPillar | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleOpenCreateModal = () => {
    setEditingPillar(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (pillar: ContentPillar) => {
    setEditingPillar(pillar);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingPillar(null);
  };

  const handleSubmitPillar = async (pillarData: Omit<ContentPillar, 'id' | 'user_id' | 'created_at' | 'updated_at'>, id?: string) => {
    setIsSubmitting(true);
    try {
      if (id) {
        await updatePillar(id, pillarData);
      } else {
        await addPillar(pillarData);
      }
      handleCloseModal();
    } catch (err) {
      console.error("Failed to save pillar:", err);
      // Error message is handled by the hook, but we can add a toast here if needed
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeletePillar = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this content pillar? This action cannot be undone.')) {
      try {
        await deletePillar(id);
      } catch (err) {
        console.error("Failed to delete pillar:", err);
      }
    }
  };

  const getPillarIcon = (pillarName: string) => {
    switch (pillarName) {
      case 'Thought Leadership': return Lightbulb;
      case 'Product Education': return Target;
      case 'Industry Insights': return TrendingUp;
      case 'Community Building': return Users;
      default: return Lightbulb;
    }
  };

  const getPillarColorClass = (hexColor: string | undefined) => {
    switch (hexColor) {
      case '#7D9A89': return 'bg-sage';
      case '#5B84B1': return 'bg-warm-blue';
      case '#8A6F9D': return 'bg-dusty-purple';
      case '#E0A800': return 'bg-warm-amber';
      case '#C87979': return 'bg-muted-rose';
      case '#6B9E7D': return 'bg-soft-emerald';
      default: return 'bg-neutral-500';
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl p-6 shadow-soft border border-neutral-100 flex items-center justify-center h-64">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-2xl p-6 shadow-soft border border-neutral-100">
        <ErrorMessage message={error} onRetry={refreshPillars} />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-6 shadow-soft border border-neutral-100">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-neutral-900">Content Pillar Strategy</h2>
        <button 
          onClick={handleOpenCreateModal}
          className="bg-sage text-white px-4 py-2 rounded-xl font-medium hover:bg-sage/90 transition-colors duration-200 flex items-center space-x-2 text-sm"
        >
          <Plus className="w-4 h-4" />
          <span>New Pillar</span>
        </button>
      </div>

      <div className="space-y-6">
        {pillars.length === 0 ? (
          <div className="text-center py-12 text-neutral-600">
            <Lightbulb className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
            <p className="mb-2">No content pillars defined yet.</p>
            <p className="text-sm text-neutral-500">Click "New Pillar" to get started!</p>
          </div>
        ) : (
          pillars.map((pillar) => {
            const Icon = getPillarIcon(pillar.name);
            const pillarColorClass = getPillarColorClass(pillar.color);
            const currentPercentage = pillar.current_percentage || 0;
            const targetPercentage = pillar.target_percentage || 100;
            const progressWidth = targetPercentage > 0 ? (currentPercentage / targetPercentage) * 100 : 0;

            return (
              <div
                key={pillar.id}
                className="p-5 border border-neutral-200 rounded-xl hover:border-neutral-300 transition-all duration-200 group"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className={`w-10 h-10 ${pillarColorClass} rounded-xl flex items-center justify-center`}>
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-neutral-900">{pillar.name}</h3>
                      {pillar.description && <p className="text-sm text-neutral-600 mt-1">{pillar.description}</p>}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <button 
                      onClick={() => handleOpenEditModal(pillar)}
                      className="p-1 hover:bg-neutral-100 rounded-lg transition-colors duration-200"
                    >
                      <Edit className="w-4 h-4 text-neutral-500" />
                    </button>
                    <button 
                      onClick={() => handleDeletePillar(pillar.id)}
                      className="p-1 hover:bg-red-100 rounded-lg transition-colors duration-200"
                    >
                      <Trash className="w-4 h-4 text-red-500" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <div className="text-sm text-neutral-600 mb-2">Content Distribution</div>
                    <div className="flex items-center space-x-3">
                      <div className="flex-1">
                        <div className="flex items-center justify-between text-sm mb-1">
                          <span>Target: {pillar.target_percentage || 0}%</span>
                          <span>Current: {pillar.current_percentage || 0}%</span>
                        </div>
                        <div className="w-full bg-neutral-100 rounded-full h-2">
                          <div
                            className={`h-2 ${pillarColorClass} rounded-full transition-all duration-500 ease-out`}
                            style={{ width: `${progressWidth}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="text-sm text-neutral-600 mb-2">Content Types</div>
                    <div className="flex flex-wrap gap-1">
                      {pillar.content_types && pillar.content_types.length > 0 ? (
                        pillar.content_types.map((type, typeIndex) => (
                          <span
                            key={typeIndex}
                            className="px-2 py-1 bg-neutral-100 text-neutral-600 rounded-lg text-xs"
                          >
                            {type}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-neutral-500">No types defined</span>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="text-sm text-neutral-600 mb-2">Key Performance Indicators</div>
                  <div className="flex flex-wrap gap-1">
                    {pillar.kpis && pillar.kpis.length > 0 ? (
                      pillar.kpis.map((kpi, kpiIndex) => (
                        <span
                          key={kpiIndex}
                          className={`px-2 py-1 ${pillarColorClass}/5 text-${pillarColorClass.replace('bg-', 'text-')} border border-${pillarColorClass.replace('bg-', '')}/20 rounded-lg text-xs font-medium`}
                        >
                          {kpi}
                        </span>
                        ))
                      ) : (
                        <span className="text-xs text-neutral-500">No KPIs defined</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <ContentPillarModal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          onSubmit={handleSubmitPillar}
          initialData={editingPillar}
          loading={isSubmitting}
        />
      </div>
    );
  };

export default ContentPillarsStrategy;