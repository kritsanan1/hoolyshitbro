import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../integrations/supabase/client';
import { useAuth } from '../contexts/AuthContext';
import { ContentPillar } from '../types/api';

interface UseContentPillarsResult {
  pillars: ContentPillar[];
  loading: boolean;
  error: string | null;
  addPillar: (pillar: Omit<ContentPillar, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => Promise<void>;
  updatePillar: (id: string, updates: Partial<ContentPillar>) => Promise<void>;
  deletePillar: (id: string) => Promise<void>;
  refreshPillars: () => Promise<void>;
}

export const useContentPillars = (): UseContentPillarsResult => {
  const { user } = useAuth();
  const [pillars, setPillars] = useState<ContentPillar[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPillars = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { data, error: fetchError } = await supabase
        .from('content_pillars')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true });

      if (fetchError) throw fetchError;
      setPillars(data || []);
    } catch (err: any) {
      console.error('Error fetching content pillars:', err);
      setError('Failed to load content pillars.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchPillars();
  }, [fetchPillars]);

  const addPillar = async (newPillar: Omit<ContentPillar, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    if (!user) {
      setError('User not authenticated.');
      return;
    }
    try {
      const { data, error: insertError } = await supabase
        .from('content_pillars')
        .insert({ ...newPillar, user_id: user.id })
        .select()
        .single();

      if (insertError) throw insertError;
      setPillars(prev => [...prev, data]);
    } catch (err: any) {
      console.error('Error adding content pillar:', err);
      setError('Failed to add content pillar.');
      throw err;
    }
  };

  const updatePillar = async (id: string, updates: Partial<ContentPillar>) => {
    if (!user) {
      setError('User not authenticated.');
      return;
    }
    try {
      const { data, error: updateError } = await supabase
        .from('content_pillars')
        .update(updates)
        .eq('id', id)
        .eq('user_id', user.id)
        .select()
        .single();

      if (updateError) throw updateError;
      setPillars(prev => prev.map(p => (p.id === id ? data : p)));
    } catch (err: any) {
      console.error('Error updating content pillar:', err);
      setError('Failed to update content pillar.');
      throw err;
    }
  };

  const deletePillar = async (id: string) => {
    if (!user) {
      setError('User not authenticated.');
      return;
    }
    try {
      const { error: deleteError } = await supabase
        .from('content_pillars')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);

      if (deleteError) throw deleteError;
      setPillars(prev => prev.filter(p => p.id !== id));
    } catch (err: any) {
      console.error('Error deleting content pillar:', err);
      setError('Failed to delete content pillar.');
      throw err;
    }
  };

  return {
    pillars,
    loading,
    error,
    addPillar,
    updatePillar,
    deletePillar,
    refreshPillars: fetchPillars,
  };
};