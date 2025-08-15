import { supabase } from '../integrations/supabase/client';

class ApiClient {
  async get<T>(endpoint: string): Promise<T> {
    // This is a mock implementation. In a real app, this would call an edge function.
    // For now, we'll simulate calls to Supabase tables based on the endpoint.
    const tableName = endpoint.split('/')[1];
    const { data, error } = await supabase.from(tableName).select('*');
    
    if (error) {
      console.error(`API GET Error (${endpoint}):`, error);
      throw new Error(error.message);
    }
    return data as T;
  }

  async post<T>(endpoint: string, body: any): Promise<T> {
    const tableName = endpoint.split('/')[1];
    const { data, error } = await supabase.from(tableName).insert(body).select();

    if (error) {
      console.error(`API POST Error (${endpoint}):`, error);
      throw new Error(error.message);
    }
    return data?.[0] as T;
  }
}

export const apiClient = new ApiClient();