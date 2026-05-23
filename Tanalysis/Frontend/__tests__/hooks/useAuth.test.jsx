import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { useAuth } from '../../src/hooks/useAuth';
import { store } from '../../src/redux/store';

vi.mock('../../src/modules/Auth/slices/authSlice', () => {
  const initialState = {
    user: null,
    isError: false,
    isSuccess: false,
    isLoading: false,
    message: '',
    accounts: [],
    currentAccountId: null,
  };

  return {
    login: vi.fn(() => ({ payload: { isError: false } })),
    logout: vi.fn(() => ({ type: 'auth/logout' })),
    register: vi.fn(() => ({ payload: { isError: false } })),
    reset: vi.fn(() => ({ type: 'auth/reset' })),
    setAccounts: vi.fn(() => ({ type: 'auth/setAccounts' })),
    addAccount: vi.fn(() => ({ type: 'auth/addAccount' })),
    setCurrentAccountId: vi.fn(() => ({ type: 'auth/setCurrentAccountId' })),
    default: (state = initialState) => state
  };
});

const wrapper = ({ children }) => <Provider store={store}>{children}</Provider>;

describe('useAuth Hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return initial auth state', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current).toHaveProperty('user');
    expect(result.current).toHaveProperty('loading');
    expect(result.current).toHaveProperty('error');
    expect(result.current).toHaveProperty('login');
    expect(result.current).toHaveProperty('signup');
    expect(result.current).toHaveProperty('logout');
    expect(result.current).toHaveProperty('isAuthenticated');
  });

  it('should return correct initial values', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.user).toBeNull();
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });

  it('should have callable login method', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(typeof result.current.login).toBe('function');
    expect(typeof result.current.signup).toBe('function');
    expect(typeof result.current.logout).toBe('function');
  });

  it('should handle logout', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      result.current.logout();
    });

    expect(result.current.isAuthenticated).toBe(false);
  });

  it('should compute isAuthenticated based on user state', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.isAuthenticated).toBe(!!result.current.user);
  });
});
