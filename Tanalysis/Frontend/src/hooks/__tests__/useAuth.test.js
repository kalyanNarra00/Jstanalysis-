import { renderHook, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { useAuth } from '../useAuth';
import authReducer, { login, logout } from '../../modules/Auth/slices/authSlice';
import axios from 'axios';
import { vi } from 'vitest';
import React from 'react';

vi.mock('axios');
vi.mock('../../modules/Auth/slices/authSlice', async () => {
  const actual = await vi.importActual('../../modules/Auth/slices/authSlice');
  return {
    ...actual,
    login: vi.fn(actual.login),
  };
});

describe('useAuth', () => {
  let store;

  beforeEach(() => {
    store = configureStore({
      reducer: {
        auth: authReducer
      }
    });
    vi.clearAllMocks();
    localStorage.clear();
  });

  const wrapper = ({ children }) => React.createElement(Provider, { store }, children);

  it('should have initial state with null user', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.user).toBeNull();
    expect(result.current.loading).toBe(false);
    expect(result.current.isAuthenticated).toBe(false);
  });

  it('should login user', async () => {
    axios.post.mockResolvedValue({
      data: {
        user: { id: 1, email: 'test@example.com' },
        token: 'jwt-token'
      }
    });

    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      await result.current.login('test@example.com', 'password123');
    });

    expect(result.current.user).toBeDefined();
    expect(result.current.isAuthenticated).toBe(true);
  });

  it('should logout user', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      result.current.logout();
    });

    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });

  it('should return error on failed login', async () => {
    axios.post.mockRejectedValue({
      response: { data: { error: 'Invalid credentials' } }
    });

    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      await result.current.login('test@example.com', 'wrong');
    });

    expect(result.current.error).toBeDefined();
    expect(result.current.isAuthenticated).toBe(false);
  });
});
