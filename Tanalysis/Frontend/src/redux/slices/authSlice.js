import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  user: (() => {
    try {
      const stored = localStorage.getItem('user');
      return stored ? JSON.parse(stored) : null;
    } catch (error) {
      console.error('Failed to parse stored user:', error);
      return null;
    }
  })(),
  token: (() => {
    try {
      return localStorage.getItem('token') || null;
    } catch (error) {
      console.error('Failed to get token from localStorage:', error);
      return null;
    }
  })(),
  loading: false,
  error: null
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loginStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    loginSuccess: (state, action) => {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.loading = false;
      localStorage.setItem('user', JSON.stringify(action.payload.user));
      localStorage.setItem('token', action.payload.token);
    },
    loginFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.error = null;
      localStorage.removeItem('user');
      localStorage.removeItem('token');
    },
    setCurrentAccount: (state, action) => {
      if (state.user) {
        state.user.currentAccountId = action.payload;
        localStorage.setItem('user', JSON.stringify(state.user));
      }
    }
  }
});

export const { loginStart, loginSuccess, loginFailure, logout, setCurrentAccount } = authSlice.actions;
export default authSlice.reducer;
