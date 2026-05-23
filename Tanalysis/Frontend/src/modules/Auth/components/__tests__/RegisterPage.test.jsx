import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import RegisterPage from '../RegisterPage';
import authReducer from '../../slices/authSlice';
import axios from 'axios';

vi.mock('axios');

describe('RegisterPage', () => {
  let store;

  beforeEach(() => {
    store = configureStore({
      reducer: {
        auth: authReducer
      }
    });
    vi.clearAllMocks();
  });

  const renderComponent = () => {
    return render(
      <Provider store={store}>
        <BrowserRouter>
          <RegisterPage />
        </BrowserRouter>
      </Provider>
    );
  };

  it('should render registration form', () => {
    renderComponent();

    expect(screen.getByPlaceholderText(/enter username/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/name@example.com/i)).toBeInTheDocument();
    expect(screen.getAllByPlaceholderText(/••••••••/)).toHaveLength(2);
  });

  it('should show error if passwords do not match', async () => {
    renderComponent();

    const usernameInput = screen.getByPlaceholderText(/enter username/i);
    const emailInput = screen.getByPlaceholderText(/name@example.com/i);
    const passwordInputs = screen.getAllByPlaceholderText(/••••••••/);
    const submitButton = screen.getByRole('button', { name: /create account/i });

    fireEvent.change(usernameInput, { target: { value: 'testuser' } });
    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    fireEvent.change(passwordInputs[0], { target: { value: 'password123' } });
    fireEvent.change(passwordInputs[1], { target: { value: 'different' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    });
  });

  it('should show error if password is too short', async () => {
    renderComponent();

    const usernameInput = screen.getByPlaceholderText(/enter username/i);
    const emailInput = screen.getByPlaceholderText(/name@example.com/i);
    const passwordInputs = screen.getAllByPlaceholderText(/••••••••/);
    const submitButton = screen.getByRole('button', { name: /create account/i });

    fireEvent.change(usernameInput, { target: { value: 'testuser' } });
    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    fireEvent.change(passwordInputs[0], { target: { value: 'short' } });
    fireEvent.change(passwordInputs[1], { target: { value: 'short' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/password must be at least 6 characters/i)).toBeInTheDocument();
    });
  });

  it('should disable submit button during form submission', async () => {
    axios.post.mockImplementation(() => new Promise(() => {}));

    renderComponent();

    const usernameInput = screen.getByPlaceholderText(/enter username/i);
    const emailInput = screen.getByPlaceholderText(/name@example.com/i);
    const passwordInputs = screen.getAllByPlaceholderText(/••••••••/);
    const submitButton = screen.getByRole('button', { name: /create account/i });

    fireEvent.change(usernameInput, { target: { value: 'testuser' } });
    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    fireEvent.change(passwordInputs[0], { target: { value: 'password123' } });
    fireEvent.change(passwordInputs[1], { target: { value: 'password123' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(submitButton).toBeDisabled();
    });
  });
});
