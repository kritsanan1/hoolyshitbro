import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../utils/api';

export function useApi<T>(endpoint: string) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await apiClient.get<T>(endpoint);
      setData(result);
    } catch (err: any) {
      setError(err.message || 'An unknown error occurred.');
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
}

export function useApiMutation<T>() {
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const mutate = async (endpoint: string, body: any) => {
    setLoading(true);
    setError(null);
    try {
      const result = await apiClient.post<T>(endpoint, body);
      return { success: true, data: result };
    } catch (err: any) {
      setError(err.message || 'An unknown error occurred.');
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  return { mutate, loading, error };
}