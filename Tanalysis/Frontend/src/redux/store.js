import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../modules/Auth/slices/authSlice';
import tradesReducer from './slices/tradesSlice';
import analyticsReducer from './slices/analyticsSlice';
import uiReducer from './slices/uiSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    trades: tradesReducer,
    analytics: analyticsReducer,
    ui: uiReducer
  }
});
