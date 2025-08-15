import { useState, useEffect, useCallback } from 'react';
import { apiClient, handleApiError, retryWithBackoff } from '../utils/api';
import { ApiResponse } from '../types/api';

export interface UseApiState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useApi<T>(
  endpoint: string,
  options: {
    immediate?: boolean;
    retry?: boolean;
    retryAttempts?: number;
  } = {}
): UseApiState<T> {
  const { immediate = true, retry = true, retryAttempts = 3 } = options;
  
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = retry
        ? await retryWithBackoff(() => apiClient.get<T>(endpoint), retryAttempts)
        : await apiClient.get<T>(endpoint);

      setData(response.data);
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setLoading(false);
    }
  }, [endpoint, retry, retryAttempts]);

  useEffect(() => {
    if (immediate) {
      fetchData();
    }
  }, [fetchData, immediate]);

  return {
    data,
    loading,
    error,
    refetch: fetchData,
  };
}

export function useApiMutation<TData, TVariables = any>() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutate = useCallback(async (
    endpoint: string,
    variables?: TVariables,
    method: 'POST' | 'PUT' | 'DELETE' = 'POST'
  ): Promise<ApiResponse<TData> | null> => {
    try {
      setLoading(true);
      setError(null);

      let response: ApiResponse<TData>;
      
      switch (method) {
        case 'POST':
          response = await apiClient.post<TData>(endpoint, variables);
          break;
        case 'PUT':
          response = await apiClient.put<TData>(endpoint, variables);
          break;
        case 'DELETE':
          response = await apiClient.delete<TData>(endpoint);
          break;
        default:
          throw new Error(`Unsupported method: ${method}`);
      }

      return response;
    } catch (err) {
      setError(handleApiError(err));
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    mutate,
    loading,
    error,
    reset: () => setError(null),
  };
}