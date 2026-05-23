import axiosInstance from './axiosInstance';

export const accountsAPI = {
  createAccount: async (accountName, accountType) => {
    const response = await axiosInstance.post('/accounts', { accountName, accountType });
    return response.data;
  },
  getUserAccounts: async () => {
    const response = await axiosInstance.get('/accounts');
    return response.data;
  },
  updateAccount: async (id, accountName) => {
    const response = await axiosInstance.put(`/accounts/${id}`, { accountName });
    return response.data;
  },
  deleteAccount: async (id) => {
    const response = await axiosInstance.delete(`/accounts/${id}`);
    return response.data;
  }
};
