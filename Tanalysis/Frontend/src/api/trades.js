import axiosInstance from './axiosInstance';

export const tradesAPI = {
  createTrade: async (accountId, tradeData) => {
    const response = await axiosInstance.post(`/trades/${accountId}`, tradeData);
    return response.data;
  },
  getTrades: async (accountId, filters = {}) => {
    const response = await axiosInstance.get(`/trades/${accountId}`, { params: filters });
    return response.data;
  },
  updateTrade: async (accountId, tradeId, tradeData) => {
    const response = await axiosInstance.put(`/trades/${accountId}/${tradeId}`, tradeData);
    return response.data;
  },
  deleteTrade: async (accountId, tradeId) => {
    const response = await axiosInstance.delete(`/trades/${accountId}/${tradeId}`);
    return response.data;
  }
};
