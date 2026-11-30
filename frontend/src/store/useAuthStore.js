import { create } from 'zustand';
import { useCareerStore } from './useCareerStore';

const getInitialAuth = () => {
  try {
    const savedToken = localStorage.getItem('nav_access_token');
    const savedUser = localStorage.getItem('nav_user_data');
    if (savedToken && savedUser) {
      const parsed = JSON.parse(savedUser);
      if (parsed && parsed.email) {
        return {
          user: parsed,
          token: savedToken,
          isAuthenticated: true,
        };
      }
    }
  } catch (err) {
    console.error('Failed to parse saved user data', err);
  }
  return {
    user: null,
    token: null,
    isAuthenticated: false,
  };
};

const initial = getInitialAuth();

export const useAuthStore = create((set, get) => ({
  user: initial.user,
  isAuthenticated: initial.isAuthenticated,
  token: initial.token,
  setUser: (user, token) => {
    const currentUser = get().user;

    // If user changed or logging in fresh, clear career store so old data doesn't bleed through
    if (user && (!currentUser || currentUser.email.toLowerCase() !== user.email.toLowerCase())) {
      useCareerStore.getState().clearCareerData();
    }

    if (token) {
      localStorage.setItem('nav_access_token', token);
    } else if (!user) {
      localStorage.removeItem('nav_access_token');
    }
    if (user) {
      localStorage.setItem('nav_user_data', JSON.stringify(user));
    } else {
      localStorage.removeItem('nav_user_data');
    }
    set({
      user,
      isAuthenticated: !!user,
      token: token || (user ? localStorage.getItem('nav_access_token') : null),
    });
  },
  logout: () => {
    localStorage.removeItem('nav_access_token');
    localStorage.removeItem('nav_user_data');
    useCareerStore.getState().clearCareerData();
    set({ user: null, isAuthenticated: false, token: null });
  },
  quickDemoLogin: () => {
    const demoUser = {
      id: 'usr-demo-123',
      email: 'alex@example.com',
      full_name: 'Alex',
      role: 'STUDENT',
    };
    const demoToken = 'mock-jwt-access-token';
    useCareerStore.getState().clearCareerData();
    localStorage.setItem('nav_access_token', demoToken);
    localStorage.setItem('nav_user_data', JSON.stringify(demoUser));
    set({ user: demoUser, isAuthenticated: true, token: demoToken });
  },
}));
