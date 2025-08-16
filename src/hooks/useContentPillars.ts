import { useState, useEffect, useCallback } from 'react';
import { ContentPillar } from '../types/api';
import { useApi } from './useApi';
import { apiServices } from '../lib/api/services';
import { useAuth } from '../contexts/AuthContext';

export function useContentPillars() {
  const { user } = useAuth();
  const [contentPillars, setContentPillars] = useState<ContentPillar[]>([]);

  // Fetch content pillars
  const {
    data: pillarsData,
    loading: loadingPillars,
    error: pillarsError,
    execute: fetchPillars,
    retry: retryFetch
  } = useApi(
    useCallback(() => {
      if (!user?.id) throw new Error('User not authenticated');
      return apiServices.contentPillars.getContentPillars(user.id);
    }, [user?.id]),
    {
      immediate: !!user?.id,
      onSuccess: (result) => {
        if (result.data) {
          setContentPillars(result.data);
        }
      },
      onError: (error) => {
        console.error('Failed to fetch content pillars:', error);
      }
    }
  );

  // Create content pillar
  const {
    loading: creatingPillar,
    error: createError,
    execute: executeCreate
  } = useApi(
    useCallback((data: Omit<ContentPillar, 'id' | 'created_at'>) => {
      return apiServices.contentPillars.createContentPillar({
        ...data,
        user_id: user?.id || ''
      });
    }, [user?.id]),
    {
      onSuccess: (result) => {
        if (result.data && result.data.length > 0) {
          setContentPillars(prev => [...prev, result.data[0]]);
        }
        fetchPillars(); // Refresh the list
      }
    }
  );

  // Update content pillar
  const {
    loading: updatingPillar,
    error: updateError,
    execute: executeUpdate
  } = useApi(
    useCallback((id: string, data: Partial<ContentPillar>) => {
      return apiServices.contentPillars.updateContentPillar(id, data);
    }, []),
    {
      onSuccess: (result) => {
        if (result.data && result.data.length > 0) {
          const updated = result.data[0];
          setContentPillars(prev => 
            prev.map(pillar => pillar.id === updated.id ? updated : pillar)
          );
        }
      }
    }
  );

  // Delete content pillar
  const {
    loading: deletingPillar,
    error: deleteError,
    execute: executeDelete
  } = useApi(
    useCallback((id: string) => {
      return apiServices.contentPillars.deleteContentPillar(id);
    }, []),
    {
      onSuccess: (_, args) => {
        const [deletedId] = args;
        setContentPillars(prev => prev.filter(pillar => pillar.id !== deletedId));
      }
    }
  );

  const createContentPillar = useCallback((data: Omit<ContentPillar, 'id' | 'user_id' | 'created_at'>) => {
    return executeCreate(data);
  }, [executeCreate]);

  const updateContentPillar = useCallback((id: string, data: Partial<ContentPillar>) => {
    return executeUpdate(id, data);
  }, [executeUpdate]);

  const deleteContentPillar = useCallback((id: string) => {
    return executeDelete(id);
  }, [executeDelete]);

  const refreshPillars = useCallback(() => {
    return fetchPillars();
  }, [fetchPillars]);

  // Calculate current percentages based on actual content
  const calculateCurrentPercentages = useCallback(() => {
    // This would typically involve analyzing actual posts/content
    // For now, return mock data
    return contentPillars.map(pillar => ({
      ...pillar,
      current_percentage: Math.floor(Math.random() * 30) + 10 // Mock percentage
    }));
  }, [contentPillars]);

  return {
    contentPillars: calculateCurrentPercentages(),
    loading: loadingPillars || creatingPillar || updatingPillar || deletingPillar,
    error: pillarsError || createError || updateError || deleteError,
    createContentPillar,
    updateContentPillar,
    deleteContentPillar,
    refreshPillars,
    retryFetch
  };
}
