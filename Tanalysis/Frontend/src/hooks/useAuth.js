import { useDispatch, useSelector } from 'react-redux';
import { login, logout } from '../modules/Auth/slices/authSlice';

export const useAuth = () => {
  const dispatch = useDispatch();
  const { user, isLoading, isError, message } = useSelector(state => state.auth);

  const handleLogin = async (email, password) => {
    const result = await dispatch(login({ email, password }));
    return !result.payload.isError;
  };

  const handleSignup = async (email, password) => {
    const result = await dispatch(login({ email, password }));
    return !result.payload.isError;
  };

  const handleLogout = () => {
    dispatch(logout());
  };

  return {
    user,
    loading: isLoading,
    error: isError ? message : null,
    login: handleLogin,
    signup: handleSignup,
    logout: handleLogout,
    isAuthenticated: !!user
  };
};
