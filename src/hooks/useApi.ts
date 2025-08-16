import { useState, useCallback, useRef, useEffect } from 'react';
import { ApiError, ApiErrorClass } from '../lib/api/apiClient';

export interface UseApiState<T> {
  data: T | null;
  loading: boolean;
  error: ApiError | null;
  retryCount: number;
}

export interface UseApiOptions {
  immediate?: boolean;
  retryAttempts?: number;
  retryDelay?: number;
  onSuccess?: (data: any) => void;
  onError?: (error: ApiError) => void;
}

export function useApi<T = any>(
  apiFunction: (...args: any[]) => Promise<T>,
  options: UseApiOptions = {}
) {
  const {
    immediate = false,
    retryAttempts = 0,
    retryDelay = 1000,
    onSuccess,
    onError
  } = options;

  const [state, setState] = useState<UseApiState<T>>({
    data: null,
    loading: false,
    error: null,
    retryCount: 0
  });

  const abortControllerRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortControllerRef.current?.abort();
    };
  }, []);

  const execute = useCallback(async (...args: any[]) => {
    // Cancel previous request
    abortControllerRef.current?.abort();
    abortControllerRef.current = new AbortController();

    setState(prev => ({
      ...prev,
      loading: true,
      error: null
    }));

    let currentRetry = 0;
    const maxRetries = retryAttempts;

    const attemptRequest = async (): Promise<void> => {
      try {
        const result = await apiFunction(...args);
        
        if (mountedRef.current) {
          setState(prev => ({
            ...prev,
            data: result,
            loading: false,
            error: null,
            retryCount: currentRetry
          }));
          onSuccess?.(result);
        }
      } catch (error) {
        const apiError = error instanceof ApiErrorClass 
          ? error 
          : new ApiErrorClass(
              error instanceof Error ? error.message : 'Unknown error occurred'
            );

        // Check if we should retry
        const shouldRetry = currentRetry < maxRetries && 
          apiError.status !== 401 && 
          apiError.status !== 403 && 
          apiError.status !== 404;

        if (shouldRetry) {
          currentRetry++;
          setTimeout(() => {
            if (mountedRef.current && !abortControllerRef.current?.signal.aborted) {
              attemptRequest();
            }
          }, retryDelay * Math.pow(2, currentRetry - 1));
        } else {
          if (mountedRef.current) {
            setState(prev => ({
              ...prev,
              loading: false,
              error: apiError,
              retryCount: currentRetry
            }));
            onError?.(apiError);
          }
        }
      }
    };

    await attemptRequest();
  }, [apiFunction, retryAttempts, retryDelay, onSuccess, onError]);

  const reset = useCallback(() => {
    abortControllerRef.current?.abort();
    setState({
      data: null,
      loading: false,
      error: null,
      retryCount: 0
    });
  }, []);

  const retry = useCallback(() => {
    execute();
  }, [execute]);

  // Execute immediately if requested
  useEffect(() => {
    if (immediate) {
      execute();
    }
  }, [immediate, execute]);

  return {
    ...state,
    execute,
    reset,
    retry,
    isIdle: !state.loading && !state.error && !state.data,
    isSuccess: !state.loading && !state.error && state.data !== null,
    isError: !state.loading && state.error !== null
  };
}

// Specialized hook for paginated data
export interface UsePaginatedApiOptions extends UseApiOptions {
  pageSize?: number;
  initialPage?: number;
}

export function usePaginatedApi<T = any>(
  apiFunction: (page: number, pageSize: number, ...args: any[]) => Promise<{
    data: T[];
    totalCount: number;
    hasMore: boolean;
  }>,
  options: UsePaginatedApiOptions = {}
) {
  const { pageSize = 20, initialPage = 1, ...apiOptions } = options;
  
  const [page, setPage] = useState(initialPage);
  const [allData, setAllData] = useState<T[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  const {
    data,
    loading,
    error,
    execute: baseExecute,
    reset: baseReset,
    retry,
    retryCount
  } = useApi(
    useCallback(
      (...args: any[]) => apiFunction(page, pageSize, ...args),
      [apiFunction, page, pageSize]
    ),
    {
      ...apiOptions,
      onSuccess: (result) => {
        if (page === 1) {
          setAllData(result.data);
        } else {
          setAllData(prev => [...prev, ...result.data]);
        }
        setHasMore(result.hasMore);
        setTotalCount(result.totalCount);
        options.onSuccess?.(result);
      }
    }
  );

  const loadMore = useCallback(() => {
    if (!loading && hasMore) {
      setPage(prev => prev + 1);
    }
  }, [loading, hasMore]);

  const refresh = useCallback(() => {
    setPage(1);
    setAllData([]);
    setHasMore(true);
    setTotalCount(0);
    baseExecute();
  }, [baseExecute]);

  const reset = useCallback(() => {
    setPage(initialPage);
    setAllData([]);
    setHasMore(true);
    setTotalCount(0);
    baseReset();
  }, [baseReset, initialPage]);

  useEffect(() => {
    if (page > 1) {
      baseExecute();
    }
  }, [page, baseExecute]);

  return {
    data: allData,
    loading,
    error,
    retryCount,
    hasMore,
    totalCount,
    page,
    execute: baseExecute,
    loadMore,
    refresh,
    reset,
    retry
  };
}

// Hook for optimistic updates
export function useOptimisticApi<T = any>(
  apiFunction: (...args: any[]) => Promise<T>,
  optimisticUpdate: (currentData: T | null, ...args: any[]) => T | null,
  options: UseApiOptions = {}
) {
  const [optimisticData, setOptimisticData] = useState<T | null>(null);
  
  const {
    data,
    loading,
    error,
    execute: baseExecute,
    reset,
    retry,
    retryCount
  } = useApi(apiFunction, {
    ...options,
    onSuccess: (result) => {
      setOptimisticData(null); // Clear optimistic data on success
      options.onSuccess?.(result);
    },
    onError: (error) => {
      setOptimisticData(null); // Clear optimistic data on error
      options.onError?.(error);
    }
  });

  const executeOptimistic = useCallback((...args: any[]) => {
    // Apply optimistic update
    const optimistic = optimisticUpdate(data, ...args);
    setOptimisticData(optimistic);
    
    // Execute actual API call
    return baseExecute(...args);
  }, [baseExecute, data, optimisticUpdate]);

  return {
    data: optimisticData !== null ? optimisticData : data,
    loading,
    error,
    retryCount,
    execute: executeOptimistic,
    reset: useCallback(() => {
      setOptimisticData(null);
      reset();
    }, [reset]),
    retry,
    isOptimistic: optimisticData !== null
  };
}
