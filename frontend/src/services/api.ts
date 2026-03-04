const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('token');
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || 'Request failed');
  }

  return response.json();
}

export interface User {
  id: string;
  email: string;
  name: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  grade: number;
  major: string;
  avatar?: string;
  bio?: string;
  wechat?: string;
  qq?: string;
  phone?: string;
  isEmailVerified: boolean;
  createdAt?: string;
}

export const authApi = {
  register: (data: {
    email: string;
    password: string;
    name: string;
    gender: 'MALE' | 'FEMALE' | 'OTHER';
    grade: number;
    major: string;
  }) => request<{ user: User; token: string }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  login: (email: string, password: string) =>
    request<{ user: User; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  verifyEmail: (email: string, code: string) =>
    request<{ message: string }>('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ email, code }),
    }),

  resendCode: (email: string) =>
    request<{ message: string }>('/auth/resend-code', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  logout: () =>
    request<{ message: string }>('/auth/logout', { method: 'POST' }),
};

export const userApi = {
  getMe: () => request<User>('/user/me'),

  updateProfile: (data: { 
    name?: string; 
    avatar?: string; 
    bio?: string; 
    major?: string;
    gender?: 'MALE' | 'FEMALE' | 'OTHER';
    grade?: number;
    wechat?: string;
    qq?: string;
    phone?: string;
  }) =>
    request<User>('/user/me', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
};

export interface Questionnaire {
  questions: Record<string, Question[]>;
  status: string;
  answers: Record<string, number | string | boolean>;
}

interface Question {
  id: string;
  text: string;
  type?: string;
  options?: string[];
  category: string;
}

export const questionnaireApi = {
  get: () => request<Questionnaire>('/questionnaire'),

  submit: (answers: Record<string, number | string | boolean>, status: string) =>
    request<Questionnaire>('/questionnaire', {
      method: 'POST',
      body: JSON.stringify({ answers, status }),
    }),

  getStatus: () => request<{ status: string; completedAt?: string }>('/questionnaire/status'),
};

export interface Cycle {
  id: string;
  startDate: string;
  endDate: string;
  matchDate: string;
  isActive: boolean;
}

export interface MatchResult {
  id: string;
  compatibilityScore: number;
  matchReasons: string[];
  partner: {
    id: string;
    name: string;
    grade: number;
    major: string;
    avatar?: string;
    wechat?: string;
    qq?: string;
    phone?: string;
  };
}

export const matchApi = {
  getCurrent: () =>
    request<{
      hasActiveCycle: boolean;
      cycle?: Cycle;
      optedIn: boolean | null;
      showResults?: boolean;
      stats?: {
        totalParticipants: number;
        totalMatches: number;
        unmatchedCount: number;
      };
      userStatus?: {
        hasMatch: boolean;
        isUnmatched: boolean;
        unmatchedReasons: string[];
      };
      match: MatchResult | null;
    }>('/match/current'),

  optIn: () => request<{ optedIn: boolean }>('/match/opt-in', { method: 'POST' }),

  optOut: () => request<{ optedIn: boolean }>('/match/opt-out', { method: 'POST' }),

  release: () => request<{ message: string }>('/match/release', { method: 'POST' }),

  getHistory: () => request<Array<{
    id: string;
    cycle: { id: string; matchDate: string };
    compatibilityScore: number;
    matchReasons: string[];
    partner: MatchResult['partner'];
    createdAt: string;
  }>>('/match/history'),
};
