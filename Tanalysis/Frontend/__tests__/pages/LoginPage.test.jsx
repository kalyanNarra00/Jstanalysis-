import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter as Router } from 'react-router-dom';
import { Provider } from 'react-redux';
import LoginPage from '../../src/pages/LoginPage';
import { store } from '../../src/redux/store';

vi.mock('../../src/hooks/useAuth', () => ({
  useAuth: vi.fn()
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => vi.fn()
  };
});

import { useAuth } from '../../src/hooks/useAuth';

const renderLoginPage = () => {
  return render(
    <Provider store={store}>
      <Router>
        <LoginPage />
      </Router>
    </Provider>
  );
};

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuth.mockReturnValue({
      user: null,
      loading: false,
      error: null,
      login: vi.fn(),
      signup: vi.fn(),
      logout: vi.fn(),
      isAuthenticated: false
    });
  });

  it('should render login form by default', () => {
    renderLoginPage();

    expect(screen.getByPlaceholderText('Email address')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign In/i })).toBeInTheDocument();
  });

  it('should toggle between login and signup modes', () => {
    renderLoginPage();

    const toggleButton = screen.getByText(/Don't have an account/i);
    fireEvent.click(toggleButton);

    expect(screen.getByRole('button', { name: /Sign Up/i })).toBeInTheDocument();
  });

  it('should display error message on login failure', async () => {
    useAuth.mockReturnValue({
      user: null,
      loading: false,
      error: 'Invalid credentials',
      login: vi.fn(),
      signup: vi.fn(),
      logout: vi.fn(),
      isAuthenticated: false
    });

    renderLoginPage();

    await waitFor(() => {
      expect(screen.getByText(/Invalid credentials/i)).toBeInTheDocument();
    });
  });

  it('should require email and password', async () => {
    renderLoginPage();

    const emailInput = screen.getByPlaceholderText('Email address');
    expect(emailInput.required).toBe(true);

    const passwordInput = screen.getByPlaceholderText('Password');
    expect(passwordInput.required).toBe(true);
  });
});
