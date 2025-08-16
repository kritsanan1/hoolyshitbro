import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse, AxiosError } from 'axios';
import { supabase } from '../../integrations/supabase/client';

// API Error types
export interface ApiError {
  message: string;
  status?: number;
  code?: string;
  details?: Record<string, any>;
}

export class ApiErrorClass extends Error {
  public status?: number;
  public code?: string;
  public details?: Record<string, any>;

  constructor(message: string, status?: number, code?: string, details?: Record<string, any>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// API Response wrapper
export interface ApiResponse<T = any> {
  data: T;
  success: boolean;
  message?: string;
  errors?: string[];
}

// Loading state management
export interface LoadingState {
  isLoading: boolean;
  error: ApiError | null;
  retryCount: number;
}

// API Client class
class ApiClient {
  private axiosInstance: AxiosInstance;
  
  constructor(baseURL?: string) {
    this.axiosInstance = axios.create({
      baseURL: baseURL || '/api',
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    // Request interceptor to add auth token
    this.axiosInstance.interceptors.request.use(
      async (config) => {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.access_token) {
          config.headers.Authorization = `Bearer ${session.access_token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor for error handling
    this.axiosInstance.interceptors.response.use(
      (response: AxiosResponse) => response,
      (error: AxiosError) => {
        const apiError = this.handleApiError(error);
        return Promise.reject(apiError);
      }
    );
  }

  private handleApiError(error: AxiosError): ApiErrorClass {
    if (error.response) {
      // Server responded with error status
      const status = error.response.status;
      const data = error.response.data as any;
      
      switch (status) {
        case 401:
          return new ApiErrorClass('Authentication required. Please log in again.', status, 'UNAUTHORIZED');
        case 403:
          return new ApiErrorClass('Access denied. You don\'t have permission for this action.', status, 'FORBIDDEN');
        case 404:
          return new ApiErrorClass('Resource not found.', status, 'NOT_FOUND');
        case 429:
          return new ApiErrorClass('Too many requests. Please try again later.', status, 'RATE_LIMITED');
        case 500:
          return new ApiErrorClass('Server error. Please try again later.', status, 'SERVER_ERROR');
        default:
          return new ApiErrorClass(
            data?.message || `Request failed with status ${status}`,
            status,
            'API_ERROR',
            data
          );
      }
    } else if (error.request) {
      // Network error
      return new ApiErrorClass(
        'Network error. Please check your connection and try again.',
        0,
        'NETWORK_ERROR'
      );
    } else {
      // Request setup error
      return new ApiErrorClass(
        error.message || 'An unexpected error occurred',
        0,
        'REQUEST_ERROR'
      );
    }
  }

  // Generic request methods
  async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.axiosInstance.get<T>(url, config);
    return response.data;
  }

  async post<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.axiosInstance.post<T>(url, data, config);
    return response.data;
  }

  async put<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.axiosInstance.put<T>(url, data, config);
    return response.data;
  }

  async patch<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.axiosInstance.patch<T>(url, data, config);
    return response.data;
  }

  async delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.axiosInstance.delete<T>(url, config);
    return response.data;
  }

  // Retry mechanism
  async withRetry<T>(
    operation: () => Promise<T>,
    maxRetries: number = 3,
    delay: number = 1000
  ): Promise<T> {
    let lastError: ApiErrorClass;
    
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error as ApiErrorClass;
        
        // Don't retry on certain errors
        if (lastError.status === 401 || lastError.status === 403 || lastError.status === 404) {
          throw lastError;
        }
        
        if (attempt < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, attempt)));
        }
      }
    }
    
    throw lastError!;
  }
}

// Create singleton instance
export const apiClient = new ApiClient();

// Supabase API client
export class SupabaseApiClient {
  // Generic Supabase operations with error handling
  async select<T>(
    table: string,
    query?: string,
    options?: { count?: 'exact' | 'planned' | 'estimated' }
  ): Promise<{ data: T[] | null; error: ApiError | null; count?: number }> {
    try {
      let request = supabase.from(table).select(query || '*', options);
      const { data, error, count } = await request;
      
      if (error) {
        return {
          data: null,
          error: {
            message: error.message,
            code: error.code,
            details: error.details
          }
        };
      }
      
      return { data, error: null, count: count || undefined };
    } catch (err) {
      return {
        data: null,
        error: {
          message: err instanceof Error ? err.message : 'Unknown database error'
        }
      };
    }
  }

  async insert<T>(
    table: string,
    data: Partial<T> | Partial<T>[],
    options?: { returning?: string }
  ): Promise<{ data: T[] | null; error: ApiError | null }> {
    try {
      const { data: result, error } = await supabase
        .from(table)
        .insert(data)
        .select(options?.returning || '*');
      
      if (error) {
        return {
          data: null,
          error: {
            message: error.message,
            code: error.code,
            details: error.details
          }
        };
      }
      
      return { data: result, error: null };
    } catch (err) {
      return {
        data: null,
        error: {
          message: err instanceof Error ? err.message : 'Unknown database error'
        }
      };
    }
  }

  async update<T>(
    table: string,
    data: Partial<T>,
    match: Record<string, any>,
    options?: { returning?: string }
  ): Promise<{ data: T[] | null; error: ApiError | null }> {
    try {
      let query = supabase.from(table).update(data);
      
      // Apply match conditions
      Object.entries(match).forEach(([key, value]) => {
        query = query.eq(key, value);
      });
      
      const { data: result, error } = await query.select(options?.returning || '*');
      
      if (error) {
        return {
          data: null,
          error: {
            message: error.message,
            code: error.code,
            details: error.details
          }
        };
      }
      
      return { data: result, error: null };
    } catch (err) {
      return {
        data: null,
        error: {
          message: err instanceof Error ? err.message : 'Unknown database error'
        }
      };
    }
  }

  async delete<T>(
    table: string,
    match: Record<string, any>
  ): Promise<{ data: T[] | null; error: ApiError | null }> {
    try {
      let query = supabase.from(table).delete();
      
      // Apply match conditions
      Object.entries(match).forEach(([key, value]) => {
        query = query.eq(key, value);
      });
      
      const { data, error } = await query.select();
      
      if (error) {
        return {
          data: null,
          error: {
            message: error.message,
            code: error.code,
            details: error.details
          }
        };
      }
      
      return { data, error: null };
    } catch (err) {
      return {
        data: null,
        error: {
          message: err instanceof Error ? err.message : 'Unknown database error'
        }
      };
    }
  }
}

export const supabaseApi = new SupabaseApiClient();
