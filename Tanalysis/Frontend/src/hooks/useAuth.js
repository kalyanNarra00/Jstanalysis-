import { useDispatch, useSelector } from 'react-redux';
import { loginStart, loginSuccess, loginFailure, logout } from '../redux/slices/authSlice';
import { authAPI } from '../api/auth';

export const useAuth = () => {
  const dispatch = useDispatch();
  const { user, token, loading, error } = useSelector(state => state.auth);

  const handleLogin = async (email, password) => {
    dispatch(loginStart());
    try {
      const data = await authAPI.login(email, password);
      dispatch(loginSuccess(data));
      return true;
    } catch (err) {
      dispatch(loginFailure(err.response?.data?.error || 'Login failed'));
      return false;
    }
  };

  const handleSignup = async (email, password) => {
    dispatch(loginStart());
    try {
      await authAPI.signup(email, password);
      const data = await authAPI.login(email, password);
      dispatch(loginSuccess(data));
      return true;
    } catch (err) {
      dispatch(loginFailure(err.response?.data?.error || 'Signup failed'));
      return false;
    }
  };

  const handleLogout = () => {
    dispatch(logout());
  };

  return {
    user,
    token,
    loading,
    error,
    login: handleLogin,
    signup: handleSignup,
    logout: handleLogout,
    isAuthenticated: !!token
  };
};
