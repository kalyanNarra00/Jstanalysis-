import axiosInstance from './axiosInstance';

export const authAPI = {
  signup: async (email, password) => {
    const response = await axiosInstance.post('/auth/signup', { email, password });
    return response.data;
  },

  login: async (email, password) => {
    const response = await axiosInstance.post('/auth/login', { email, password });
    return response.data;
  },

  logout: async () => {
    const response = await axiosInstance.post('/auth/logout');
    return response.data;
  }
};
