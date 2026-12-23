import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { apiFetch, ApiError } from '../services/api';
import type { PresenceStatus, User } from '../types/chat';

interface BackendUser {
  _id: string;
  name: string;
  email: string;
  avatar?: string;
  status?: PresenceStatus;
  lastSeen?: string;
}

interface AuthResponse {
  status: string;
  user: BackendUser;
}

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  updateProfile: (updates: Partial<Pick<User, 'name' | 'role'>>) => Promise<void>;
  updateAvatar: (file: File) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapBackendUser(raw: BackendUser): User {
  return {
    id: raw._id,
    name: raw.name,
    avatar: raw.avatar || '/avatars/avatar-1.webp',
    status: raw.status || 'online',
    role: '',
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiFetch<AuthResponse>('/auth/me')
      .then((res) => {
        if (active) setUser(mapBackendUser(res.user));
      })
      .catch((error: unknown) => {
        if (!active) return;
        // 401 simply means no active session cookie
        if (!(error instanceof ApiError && error.status === 401)) {
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiFetch<AuthResponse>('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    setUser(mapBackendUser(res.user));
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const res = await apiFetch<AuthResponse>('/auth/register', {
      method: 'POST',
      body: { name, email, password },
    });
    setUser(mapBackendUser(res.user));
  }, []);

  const updateProfile = useCallback(async (updates: Partial<Pick<User, 'name' | 'role'>>) => {
    const payload: Record<string, string> = {};
    if (updates.name !== undefined && updates.name.trim().length >= 2) {
      payload.name = updates.name.trim();
    }
    if (Object.keys(payload).length === 0) return;

    const res = await apiFetch<AuthResponse>('/users/me', {
      method: 'PATCH',
      body: payload,
    });
    setUser(mapBackendUser(res.user));
  }, []);

  const updateAvatar = useCallback(async (file: File) => {
    const formData = new FormData();
    formData.append('avatar', file);
    const response = await fetch('/api/users/me/avatar', {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });
    const data = (await response.json().catch(() => ({}))) as {
      user?: BackendUser;
      message?: string;
    };
    if (!response.ok || !data.user) {
      throw new ApiError(data.message || 'Failed to upload avatar.', response.status);
    }
    setUser(mapBackendUser(data.user));
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: user !== null,
        isLoading,
        login,
        register,
        updateProfile,
        updateAvatar,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
