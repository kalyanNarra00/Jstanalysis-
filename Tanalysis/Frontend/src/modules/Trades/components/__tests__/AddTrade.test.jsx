import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import AddTrade from '../AddTrade';
import tradeReducer from '../../slices/tradeSlice';
import accountReducer from '../../../Accounts/slices/accountSlice';
import authReducer from '../../../Auth/slices/authSlice';
import axios from 'axios';

vi.mock('axios');

describe('AddTrade', () => {
  let store;

  beforeEach(() => {
    store = configureStore({
      reducer: {
        trade: tradeReducer,
        account: accountReducer,
        auth: (state = { user: { id: 1, token: 'test' } }) => state
      }
    });
    vi.clearAllMocks();
  });

  const renderComponent = (isOpen = true, onClose = vi.fn()) => {
    return render(
      <Provider store={store}>
        <AddTrade isOpen={isOpen} onClose={onClose} />
      </Provider>
    );
  };

  it('should not render when isOpen is false', () => {
    const { container } = renderComponent(false);
    expect(container.firstChild).toBeNull();
  });

  it('should render form when isOpen is true', () => {
    renderComponent();

    expect(screen.getByRole('button', { name: /long/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /short/i })).toBeInTheDocument();
    expect(screen.getByText('Add New Trade')).toBeInTheDocument();
  });

  it('should toggle between BUY and SELL', () => {
    renderComponent();

    const longButton = screen.getByRole('button', { name: /long/i });
    const shortButton = screen.getByRole('button', { name: /short/i });

    // Long button should be active initially
    expect(longButton).toHaveClass('bg-[#10b981]');

    // Click short button
    fireEvent.click(shortButton);

    // Short button should now be active
    expect(shortButton).toHaveClass('bg-[#ef4444]');
  });

  it('should submit form with trade data', async () => {
    axios.post.mockResolvedValue({
      data: { trade: { id: 1, symbol: 'EURUSD' } }
    });

    const onClose = vi.fn();
    renderComponent(true, onClose);

    const submitButton = screen.getByRole('button', { name: /add trade/i });

    await waitFor(() => {
      fireEvent.click(submitButton);
    });

    expect(axios.post).toHaveBeenCalled();
  });
});
