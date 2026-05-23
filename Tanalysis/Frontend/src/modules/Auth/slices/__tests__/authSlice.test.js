import { configureStore } from '@reduxjs/toolkit';
import authReducer, { register, login, logout } from '../authSlice';
import axios from 'axios';

vi.mock('axios');

describe('authSlice', () => {
  let store;

  beforeEach(() => {
    store = configureStore({
      reducer: {
        auth: authReducer
      }
    });
  });

  describe('register', () => {
    it('should handle register.fulfilled', async () => {
      const userData = { id: 1, email: 'test@example.com', token: 'jwt-token' };
      axios.post.mockResolvedValue({
        data: {
          user: userData
        }
      });

      await store.dispatch(register({ email: 'test@example.com', password: 'password123' }));
      const state = store.getState().auth;

      expect(state.isSuccess).toBe(true);
      expect(state.isLoading).toBe(false);
      expect(state.user).toEqual(userData);
    });

    it('should handle register.rejected', async () => {
      axios.post.mockRejectedValue({
        response: { data: { error: 'User already exists' } }
      });

      await store.dispatch(register({ email: 'test@example.com', password: 'password123' }));
      const state = store.getState().auth;

      expect(state.isError).toBe(true);
      expect(state.isLoading).toBe(false);
      expect(state.message).toContain('User already exists');
    });

    it('should set isLoading during register.pending', async () => {
      axios.post.mockImplementation(() => new Promise(() => {}));

      store.dispatch(register({ email: 'test@example.com', password: 'password123' }));
      const state = store.getState().auth;

      expect(state.isLoading).toBe(true);
    });
  });

  describe('login', () => {
    it('should handle login.fulfilled', async () => {
      const userData = { id: 1, email: 'test@example.com', token: 'jwt-token' };
      axios.post.mockResolvedValue({
        data: {
          user: { id: 1, email: 'test@example.com' },
          token: 'jwt-token'
        }
      });

      await store.dispatch(login({ email: 'test@example.com', password: 'password123' }));
      const state = store.getState().auth;

      expect(state.isSuccess).toBe(true);
      expect(state.user).toBeDefined();
      expect(state.user.id).toBe(1);
    });

    it('should handle login.rejected', async () => {
      axios.post.mockRejectedValue({
        response: { data: { error: 'Invalid email or password' } }
      });

      await store.dispatch(login({ email: 'test@example.com', password: 'wrong' }));
      const state = store.getState().auth;

      expect(state.isError).toBe(true);
      expect(state.user).toBeNull();
    });
  });

  describe('logout', () => {
    it('should clear user on logout', () => {
      store.dispatch(logout());
      const state = store.getState().auth;

      expect(state.user).toBeNull();
      expect(state.isError).toBe(false);
      expect(state.isSuccess).toBe(false);
    });
  });
});
