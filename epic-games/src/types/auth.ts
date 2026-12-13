export interface User {
  id: string;
  displayName: string;
  email: string;
  createdAt: string;
  avatarUrl?: string | null;
  roles: string[];
  emailConfirmed: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface RegisterRequest {
  displayName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface CookieSessionResponse {
  accessToken: string;
  expiresAt: string;
  refreshTokenExpiresAt: string;
  user: User;
}

export interface ActiveSession {
  id: string;
  createdAt: string;
  expiresAt: string;
  lastUsedAt: string | null;
  isCurrent: boolean;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  rememberMe: boolean;
}
