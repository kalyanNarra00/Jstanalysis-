import { useDispatch, useSelector } from 'react-redux';
import { fetchTradesStart, fetchTradesSuccess, fetchTradesFailure, addTrade, deleteTrade } from '../redux/slices/tradesSlice';
import { tradesAPI } from '../api/trades';

export const useTrades = () => {
  const dispatch = useDispatch();
  const { trades, loading, error } = useSelector(state => state.trades);
  const { currentAccountId } = useSelector(state => state.auth);

  const getTrades = async (filters = {}) => {
    dispatch(fetchTradesStart());
    try {
      const data = await tradesAPI.getTrades(currentAccountId, filters);
      dispatch(fetchTradesSuccess(data));
      return data;
    } catch (err) {
      dispatch(fetchTradesFailure(err.response?.data?.error || 'Failed to load trades'));
      return [];
    }
  };

  const createTrade = async (tradeData) => {
    try {
      const trade = await tradesAPI.createTrade(currentAccountId, tradeData);
      dispatch(addTrade(trade));
      return true;
    } catch (err) {
      console.error('Failed to create trade:', err);
      return false;
    }
  };

  const removeTrade = async (tradeId) => {
    try {
      await tradesAPI.deleteTrade(currentAccountId, tradeId);
      dispatch(deleteTrade(tradeId));
      return true;
    } catch (err) {
      console.error('Failed to delete trade:', err);
      return false;
    }
  };

  return { trades, loading, error, getTrades, createTrade, removeTrade };
};
