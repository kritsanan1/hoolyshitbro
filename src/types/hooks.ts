import { ApiError } from '../lib/api/apiClient';

// Base hook state interface
export interface BaseHookState<T> {
  data: T | null;
  loading: boolean;
  error: ApiError | null;
  retryCount: number;
}

// Extended hook state with additional methods
export interface UseApiReturn<T> extends BaseHookState<T> {
  execute: (...args: any[]) => Promise<void>;
  reset: () => void;
  retry: () => void;
  isIdle: boolean;
  isSuccess: boolean;
  isError: boolean;
}

// Paginated data interface
export interface PaginatedData<T> {
  data: T[];
  totalCount: number;
  hasMore: boolean;
  page: number;
}

// Paginated hook return interface
export interface UsePaginatedApiReturn<T> {
  data: T[];
  loading: boolean;
  error: ApiError | null;
  retryCount: number;
  hasMore: boolean;
  totalCount: number;
  page: number;
  execute: (...args: any[]) => Promise<void>;
  loadMore: () => void;
  refresh: () => void;
  reset: () => void;
  retry: () => void;
}

// Optimistic update hook interface
export interface UseOptimisticApiReturn<T> extends UseApiReturn<T> {
  isOptimistic: boolean;
}

// Form hook state interface
export interface UseFormState<T> {
  values: T;
  errors: Partial<Record<keyof T, string>>;
  touched: Partial<Record<keyof T, boolean>>;
  isValid: boolean;
  isSubmitting: boolean;
  isDirty: boolean;
}

// Form hook return interface
export interface UseFormReturn<T> extends UseFormState<T> {
  setValue: (field: keyof T, value: any) => void;
  setValues: (values: Partial<T>) => void;
  setError: (field: keyof T, error: string) => void;
  setErrors: (errors: Partial<Record<keyof T, string>>) => void;
  clearError: (field: keyof T) => void;
  clearErrors: () => void;
  setTouched: (field: keyof T, touched?: boolean) => void;
  validateField: (field: keyof T) => boolean;
  validateForm: () => boolean;
  handleSubmit: (onSubmit: (values: T) => Promise<void> | void) => (e?: React.FormEvent) => Promise<void>;
  reset: (values?: Partial<T>) => void;
}

// Local storage hook interface
export interface UseLocalStorageReturn<T> {
  value: T;
  setValue: (value: T | ((prev: T) => T)) => void;
  removeValue: () => void;
}

// Debounced value hook interface
export interface UseDebouncedValueReturn<T> {
  debouncedValue: T;
  isDebouncing: boolean;
}

// Window size hook interface
export interface UseWindowSizeReturn {
  width: number;
  height: number;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
}

// Intersection observer hook interface
export interface UseIntersectionObserverReturn {
  ref: React.RefObject<HTMLElement>;
  inView: boolean;
  entry: IntersectionObserverEntry | null;
}

// Upload hook state interface
export interface UseUploadState {
  uploading: boolean;
  progress: number;
  error: string | null;
  uploadedFiles: Array<{
    file: File;
    url: string;
    id: string;
  }>;
}

// Upload hook return interface
export interface UseUploadReturn extends UseUploadState {
  uploadFile: (file: File) => Promise<string>;
  uploadFiles: (files: File[]) => Promise<string[]>;
  removeFile: (id: string) => void;
  reset: () => void;
}

// Clipboard hook interface
export interface UseClipboardReturn {
  copied: boolean;
  copy: (text: string) => Promise<boolean>;
  reset: () => void;
}

// Previous value hook interface
export interface UsePreviousReturn<T> {
  previous: T | undefined;
  current: T;
  hasChanged: boolean;
}

// Toggle hook interface
export interface UseToggleReturn {
  value: boolean;
  toggle: () => void;
  setTrue: () => void;
  setFalse: () => void;
  setValue: (value: boolean) => void;
}

// Counter hook interface
export interface UseCounterReturn {
  count: number;
  increment: () => void;
  decrement: () => void;
  reset: () => void;
  set: (value: number) => void;
}

// Array hook interface
export interface UseArrayReturn<T> {
  array: T[];
  push: (item: T) => void;
  pop: () => T | undefined;
  shift: () => T | undefined;
  unshift: (item: T) => void;
  insert: (index: number, item: T) => void;
  remove: (index: number) => void;
  update: (index: number, item: T) => void;
  clear: () => void;
  set: (array: T[]) => void;
  filter: (predicate: (item: T, index: number) => boolean) => void;
  sort: (compareFn?: (a: T, b: T) => number) => void;
}

// Map hook interface
export interface UseMapReturn<K, V> {
  map: Map<K, V>;
  set: (key: K, value: V) => void;
  get: (key: K) => V | undefined;
  has: (key: K) => boolean;
  delete: (key: K) => boolean;
  clear: () => void;
  size: number;
  keys: K[];
  values: V[];
  entries: [K, V][];
}

// Set hook interface
export interface UseSetReturn<T> {
  set: Set<T>;
  add: (item: T) => void;
  remove: (item: T) => boolean;
  toggle: (item: T) => void;
  has: (item: T) => boolean;
  clear: () => void;
  size: number;
  values: T[];
}

// Network status hook interface
export interface UseNetworkStatusReturn {
  isOnline: boolean;
  isOffline: boolean;
  downlink?: number;
  effectiveType?: string;
  saveData?: boolean;
}

// Geolocation hook interface
export interface UseGeolocationReturn {
  loading: boolean;
  error: GeolocationPositionError | null;
  position: GeolocationPosition | null;
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  timestamp: number | null;
  getCurrentPosition: () => void;
}

// Media query hook interface
export interface UseMediaQueryReturn {
  matches: boolean;
}

// Idle timer hook interface
export interface UseIdleTimerReturn {
  isIdle: boolean;
  lastActive: Date | null;
  reset: () => void;
  pause: () => void;
  resume: () => void;
}

// Undo/Redo hook interface
export interface UseUndoRedoReturn<T> {
  state: T;
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
  set: (newState: T) => void;
  reset: (initialState: T) => void;
}

// Feature flag hook interface
export interface UseFeatureFlagReturn {
  isEnabled: (flag: string) => boolean;
  getAllFlags: () => Record<string, boolean>;
  refreshFlags: () => Promise<void>;
}

// Theme hook interface
export interface UseThemeReturn {
  theme: 'light' | 'dark' | 'system';
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  isDark: boolean;
  systemTheme: 'light' | 'dark';
}

// Permissions hook interface
export interface UsePermissionsReturn {
  permissions: Record<string, boolean>;
  hasPermission: (permission: string) => boolean;
  requestPermission: (permission: string) => Promise<boolean>;
  refreshPermissions: () => Promise<void>;
}
