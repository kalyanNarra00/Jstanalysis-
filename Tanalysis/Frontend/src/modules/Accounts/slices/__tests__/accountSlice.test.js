import { configureStore } from '@reduxjs/toolkit';
import accountReducer, { getAccounts, addAccount } from '../accountSlice';
import axios from 'axios';

vi.mock('axios');

describe('accountSlice', () => {
  let store;

  beforeEach(() => {
    store = configureStore({
      reducer: {
        account: accountReducer,
        auth: (state = { user: { token: 'test-token' } }) => state
      }
    });
    vi.clearAllMocks();
  });

  describe('getAccounts', () => {
    it('should handle getAccounts.fulfilled', async () => {
      const accountsList = [
        { AccountId: 1, AccountName: 'Account 1', Broker: 'Broker1' },
        { AccountId: 2, AccountName: 'Account 2', Broker: 'Broker2' }
      ];
      axios.get.mockResolvedValue({
        data: { accounts: accountsList }
      });

      await store.dispatch(getAccounts(1));
      const state = store.getState().account;

      expect(state.accounts).toHaveLength(2);
      expect(state.isSuccess).toBe(true);
      expect(state.isLoading).toBe(false);
    });

    it('should handle getAccounts.rejected', async () => {
      axios.get.mockRejectedValue({
        response: { data: { message: 'Failed to fetch accounts' } }
      });

      await store.dispatch(getAccounts(1));
      const state = store.getState().account;

      expect(state.isError).toBe(true);
      expect(state.message).toContain('Failed to fetch accounts');
    });
  });

  describe('addAccount', () => {
    it('should handle addAccount.fulfilled', async () => {
      const newAccount = { AccountId: 3, AccountName: 'New Account', Broker: 'Broker3' };
      axios.post.mockResolvedValue({
        data: { account: newAccount }
      });

      await store.dispatch(addAccount({ userId: 1, accountData: newAccount }));
      const state = store.getState().account;

      expect(state.isSuccess).toBe(true);
      expect(state.accounts).toContainEqual(newAccount);
    });
  });
});
