import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  trades: [],
  loading: false,
  error: null,
  filters: {
    dateRange: { start: null, end: null },
    assetType: null
  }
};

const tradesSlice = createSlice({
  name: 'trades',
  initialState,
  reducers: {
    fetchTradesStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    fetchTradesSuccess: (state, action) => {
      state.trades = action.payload;
      state.loading = false;
    },
    fetchTradesFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    addTrade: (state, action) => {
      state.trades.unshift(action.payload);
    },
    updateTrade: (state, action) => {
      const index = state.trades.findIndex(t => t.id === action.payload.id);
      if (index !== -1) {
        state.trades[index] = action.payload;
      }
    },
    deleteTrade: (state, action) => {
      state.trades = state.trades.filter(t => t.id !== action.payload);
    },
    setFilters: (state, action) => {
      state.filters = action.payload;
    }
  }
});

export const {
  fetchTradesStart,
  fetchTradesSuccess,
  fetchTradesFailure,
  addTrade,
  updateTrade,
  deleteTrade,
  setFilters
} = tradesSlice.actions;

export default tradesSlice.reducer;
