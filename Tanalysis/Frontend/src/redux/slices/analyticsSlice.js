import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  metrics: {
    winRate: 0,
    pnl: 0,
    profitFactor: 0,
    drawdown: 0,
    riskReward: 0,
    totalTrades: 0
  },
  charts: {
    equityCurve: [],
    winLossDistribution: [],
    monthlyPnL: []
  },
  calendar: {},
  loading: false,
  error: null
};

const analyticsSlice = createSlice({
  name: 'analytics',
  initialState,
  reducers: {
    fetchAnalyticsStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    fetchAnalyticsSuccess: (state, action) => {
      state.metrics = action.payload.metrics;
      state.charts = action.payload.charts;
      state.loading = false;
    },
    fetchAnalyticsFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    setCalendar: (state, action) => {
      state.calendar = action.payload;
    }
  }
});

export const {
  fetchAnalyticsStart,
  fetchAnalyticsSuccess,
  fetchAnalyticsFailure,
  setCalendar
} = analyticsSlice.actions;

export default analyticsSlice.reducer;
