import type {
  AdminUser,
  DashboardMetrics,
  Department,
  Employee,
  EmployeePayload,
  ValidationErrors,
} from '../types.ts';

export class ApiError extends Error {
  status: number;
  errors?: ValidationErrors;

  constructor(message: string, status: number, errors?: ValidationErrors) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

let authToken: string | null = null;
let onUnauthorizedCallback: (() => void) | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

export function setOnUnauthorized(handler: () => void): void {
  onUnauthorizedCallback = handler;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && authToken && onUnauthorizedCallback) {
      authToken = null;
      onUnauthorizedCallback();
    }
    throw new ApiError(
      data.error || 'An unexpected server error occurred.',
      response.status,
      data.errors
    );
  }

  return data as T;
}

export const api = {
  getAuthStatus: () =>
    request<{ needsSetup: boolean; envAdminConfigured: boolean }>('/api/auth/status'),

  setupAdmin: (payload: {
    fullName: string;
    username: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) =>
    request<{ token: string; admin: AdminUser }>('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { identifier: string; password: string }) =>
    request<{ token: string; admin: AdminUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () =>
    request<{ success: boolean }>('/api/auth/logout', {
      method: 'POST',
    }),

  getMe: () => request<{ admin: AdminUser }>('/api/auth/me'),

  getDashboard: () => request<DashboardMetrics>('/api/dashboard'),

  getDepartments: () => request<{ departments: Department[] }>('/api/departments'),

  createDepartment: (payload: { name: string; code: string; description: string }) =>
    request<{ department: Department }>('/api/departments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteDepartment: (id: number) =>
    request<{ success: boolean }>(`/api/departments/${id}`, {
      method: 'DELETE',
    }),

  getEmployees: (params?: { search?: string; departmentId?: string; designation?: string }) => {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.departmentId && params.departmentId !== 'all') {
      query.set('departmentId', params.departmentId);
    }
    if (params?.designation && params.designation !== 'all') {
      query.set('designation', params.designation);
    }
    const qs = query.toString();
    return request<{ employees: Employee[] }>(`/api/employees${qs ? `?${qs}` : ''}`);
  },

  createEmployee: (payload: EmployeePayload) =>
    request<{ employee: Employee }>('/api/employees', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateEmployee: (id: number, payload: EmployeePayload) =>
    request<{ employee: Employee }>(`/api/employees/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteEmployee: (id: number) =>
    request<{ success: boolean }>(`/api/employees/${id}`, {
      method: 'DELETE',
    }),
};
