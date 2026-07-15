const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

// Helper to get auth headers
function getHeaders(tokenOverride?: string): HeadersInit {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };

  const token = tokenOverride || (typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null);
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return headers;
}

export async function apiFetch(endpoint: string, options: RequestInit = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      ...getHeaders(),
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const errorMessage = errorData.message || `API error: ${response.statusText}`;
    
    // Create an error object with validation errors if available
    const error: any = new Error(errorMessage);
    error.status = response.status;
    error.errors = errorData.errors;
    throw error;
  }

  // Handle logout or delete endpoints that might return empty or null responses
  if (response.status === 204) {
    return null;
  }

  return response.json();
}

// Authentication API methods
export const authApi = {
  login: async (credentials: any) => {
    const data = await apiFetch('/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    if (data.access_token) {
      localStorage.setItem('auth_token', data.access_token);
      localStorage.setItem('user_profile', JSON.stringify(data.user));
    }
    return data;
  },
  logout: async () => {
    try {
      await apiFetch('/logout', { method: 'POST' });
    } finally {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user_profile');
    }
  },
  me: async () => {
    return apiFetch('/me');
  },
};

// Assets API methods
export const assetsApi = {
  list: async (filters: { status?: string; criticality_level?: string; search?: string } = {}) => {
    const params = new URLSearchParams();
    if (filters.status) params.append('status', filters.status);
    if (filters.criticality_level) params.append('criticality_level', filters.criticality_level);
    if (filters.search) params.append('search', filters.search);

    const query = params.toString() ? `?${params.toString()}` : '';
    return apiFetch(`/assets${query}`);
  },
  get: async (id: number | string) => {
    return apiFetch(`/assets/${id}`);
  },
  create: async (payload: any) => {
    return apiFetch('/assets', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  relocate: async (id: number | string, payload: any) => {
    return apiFetch(`/assets/${id}/relocate`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  delete: async (id: number | string) => {
    return apiFetch(`/assets/${id}`, {
      method: 'DELETE',
    });
  },
  letters: async () => {
    return apiFetch('/letters');
  },
};

// Analytics API methods
export const analyticsApi = {
  getIsoDashboard: async () => {
    return apiFetch('/analytics/iso-dashboard');
  },
};
