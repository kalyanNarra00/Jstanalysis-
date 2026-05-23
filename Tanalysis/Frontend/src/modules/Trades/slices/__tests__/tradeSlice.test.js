import { configureStore } from '@reduxjs/toolkit';
import tradeReducer, { addTrade, getTrades, deleteTrade } from '../tradeSlice';
import axios from 'axios';

vi.mock('axios');

describe('tradeSlice', () => {
  let store;

  beforeEach(() => {
    store = configureStore({
      reducer: {
        trade: tradeReducer,
        auth: (state = { user: { token: 'test-token' } }) => state
      }
    });
  });

  describe('addTrade', () => {
    it('should handle addTrade.fulfilled', async () => {
      const tradeData = { id: 1, symbol: 'EURUSD', side: 'BUY', quantity: 0.1 };
      axios.post.mockResolvedValue({
        data: { trade: tradeData }
      });

      await store.dispatch(addTrade(tradeData));
      const state = store.getState().trade;

      expect(state.isSuccess).toBe(true);
      expect(state.isLoading).toBe(false);
      expect(state.trades).toContainEqual(tradeData);
    });

    it('should handle addTrade.rejected', async () => {
      axios.post.mockRejectedValue({
        response: { data: { message: 'Failed to create trade' } }
      });

      await store.dispatch(addTrade({ symbol: 'EURUSD' }));
      const state = store.getState().trade;

      expect(state.isError).toBe(true);
      expect(state.message).toContain('Failed to create trade');
    });
  });

  describe('getTrades', () => {
    it('should handle getTrades.fulfilled', async () => {
      const tradesList = [
        { id: 1, symbol: 'EURUSD', side: 'BUY' },
        { id: 2, symbol: 'GBPUSD', side: 'SELL' }
      ];
      axios.get.mockResolvedValue({
        data: { trades: tradesList, currentPage: 1, totalPages: 1, totalCount: 2 }
      });

      await store.dispatch(getTrades({ userId: 1 }));
      const state = store.getState().trade;

      expect(state.trades).toHaveLength(2);
      expect(state.totalCount).toBe(2);
      expect(state.isLoading).toBe(false);
    });
  });

  describe('deleteTrade', () => {
    it('should handle deleteTrade.fulfilled', async () => {
      // Set initial state with trades
      const initialState = {
        ...store.getState().trade,
        trades: [{ id: 1, symbol: 'EURUSD' }, { id: 2, symbol: 'GBPUSD' }]
      };

      // Create a new store with initial trade state
      const testStore = configureStore({
        reducer: {
          trade: (state = initialState, action) => {
            // Use the actual trade reducer
            return tradeReducer(state, action);
          },
          auth: (state = { user: { token: 'test-token' } }) => state
        }
      });

      axios.delete.mockResolvedValue({ data: {} });
      await testStore.dispatch(deleteTrade({ userId: 1, tradeId: 1 }));
      const state = testStore.getState().trade;

      expect(state.isSuccess).toBe(true);
      expect(state.trades.find(t => t.id === 1)).toBeUndefined();
    });
  });
});
