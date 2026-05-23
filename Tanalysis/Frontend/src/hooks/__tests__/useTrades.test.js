import { renderHook, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { useTrades } from '../useTrades';
import tradeReducer, { getTrades, addTrade, deleteTrade } from '../../modules/Trades/slices/tradeSlice';
import axios from 'axios';
import { vi } from 'vitest';
import React from 'react';

vi.mock('axios');

describe('useTrades', () => {
  let store;

  beforeEach(() => {
    store = configureStore({
      reducer: {
        trade: tradeReducer,
        auth: (state = { user: { token: 'test-token' } }) => state
      }
    });
    vi.clearAllMocks();
  });

  const wrapper = ({ children }) => React.createElement(Provider, { store }, children);

  it('should have initial state with empty trades', () => {
    const { result } = renderHook(() => useTrades(), { wrapper });

    expect(result.current.trades).toEqual([]);
    expect(result.current.loading).toBe(false);
  });

  it('should fetch trades', async () => {
    axios.get.mockResolvedValue({
      data: {
        trades: [{ id: 1, symbol: 'EURUSD' }],
        currentPage: 1,
        totalPages: 1,
        totalCount: 1
      }
    });

    const { result } = renderHook(() => useTrades(), { wrapper });

    await act(async () => {
      await result.current.fetchTrades(1);
    });

    expect(result.current.trades).toHaveLength(1);
  });

  it('should create trade', async () => {
    axios.post.mockResolvedValue({
      data: { trade: { id: 1, symbol: 'EURUSD', side: 'BUY' } }
    });

    const { result } = renderHook(() => useTrades(), { wrapper });
    const tradeData = { symbol: 'EURUSD', side: 'BUY', quantity: 0.1 };

    await act(async () => {
      await result.current.createTrade(tradeData);
    });

    expect(result.current.trades).toContainEqual(
      expect.objectContaining({ symbol: 'EURUSD' })
    );
  });

  it('should delete trade', async () => {
    axios.delete.mockResolvedValue({ data: {} });

    const { result } = renderHook(() => useTrades(), { wrapper });

    await act(async () => {
      await result.current.removeTrade(1, 1);
    });

    expect(result.current.loading).toBe(false);
  });
});
