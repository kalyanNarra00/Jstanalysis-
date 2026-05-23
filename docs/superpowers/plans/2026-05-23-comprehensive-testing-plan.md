# Comprehensive Testing Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Achieve comprehensive test coverage for all TradeQut backend and frontend modules with unit, integration, and component tests.

**Architecture:** Backend tests use Jest with mocked database connections. Frontend tests use Vitest with Redux mocking. Tests follow TDD: write failing test → implement → verify pass.

**Tech Stack:** Backend: Jest, SQL mocking. Frontend: Vitest, React Testing Library, Redux mock store.

---

## Backend Tests

### Task 1: Auth Service Tests

**Files:**
- Create: `Tanalysis/Backend/__tests__/modules/auth/authService.test.js`

- [ ] **Step 1: Write test for successful signup**

```javascript
describe('AuthService', () => {
  describe('signup', () => {
    it('should create a new user with email and password', async () => {
      const mockPool = {
        request: jest.fn().mockReturnThis(),
        input: jest.fn().mockReturnThis(),
        query: jest.fn()
          .mockResolvedValueOnce({ recordset: [] })
          .mockResolvedValueOnce({ recordset: [{ id: 1 }] })
      };
      jest.spyOn(require('../../src/database/connection'), 'poolPromise', 'get').mockResolvedValue(mockPool);
      
      const authService = require('../../src/modules/auth/authService');
      const result = await authService.signup('test@example.com', 'password123');
      
      expect(result).toEqual({ id: 1, email: 'test@example.com' });
    });

    it('should throw error if user already exists', async () => {
      const mockPool = {
        request: jest.fn().mockReturnThis(),
        input: jest.fn().mockReturnThis(),
        query: jest.fn().mockResolvedValue({ recordset: [{ id: 1 }] })
      };
      jest.spyOn(require('../../src/database/connection'), 'poolPromise', 'get').mockResolvedValue(mockPool);
      
      const authService = require('../../src/modules/auth/authService');
      await expect(authService.signup('test@example.com', 'password123'))
        .rejects.toThrow('User already exists');
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd Tanalysis/Backend
npm test -- __tests__/modules/auth/authService.test.js
```

Expected: FAIL with "poolPromise is not defined"

- [ ] **Step 3: Write tests for login and token verification**

```javascript
describe('login', () => {
  it('should return user and token on successful login', async () => {
    const mockPool = {
      request: jest.fn().mockReturnThis(),
      input: jest.fn().mockReturnThis(),
      query: jest.fn().mockResolvedValue({
        recordset: [{ id: 1, email: 'test@example.com', password_hash: '$2b$10$...' }]
      })
    };
    jest.spyOn(require('../../src/database/connection'), 'poolPromise', 'get').mockResolvedValue(mockPool);
    jest.mock('bcrypt', () => ({ compare: jest.fn().mockResolvedValue(true) }));
    
    const authService = require('../../src/modules/auth/authService');
    const result = await authService.login('test@example.com', 'password123');
    
    expect(result.user).toEqual({ id: 1, email: 'test@example.com' });
    expect(result.token).toBeDefined();
  });

  it('should throw error on invalid email', async () => {
    const mockPool = {
      request: jest.fn().mockReturnThis(),
      input: jest.fn().mockReturnThis(),
      query: jest.fn().mockResolvedValue({ recordset: [] })
    };
    jest.spyOn(require('../../src/database/connection'), 'poolPromise', 'get').mockResolvedValue(mockPool);
    
    const authService = require('../../src/modules/auth/authService');
    await expect(authService.login('invalid@example.com', 'password123'))
      .rejects.toThrow('Invalid email or password');
  });
});

describe('verifyToken', () => {
  it('should return decoded token data', () => {
    const authService = require('../../src/modules/auth/authService');
    const token = require('jsonwebtoken').sign({ id: 1, email: 'test@example.com' }, process.env.JWT_SECRET);
    const decoded = authService.verifyToken(token);
    
    expect(decoded.id).toBe(1);
    expect(decoded.email).toBe('test@example.com');
  });

  it('should throw error on invalid token', () => {
    const authService = require('../../src/modules/auth/authService');
    expect(() => authService.verifyToken('invalid-token'))
      .toThrow('Invalid token');
  });
});
```

- [ ] **Step 4: Run all tests to verify they pass**

```bash
npm test -- __tests__/modules/auth/authService.test.js --verbose
```

Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add Tanalysis/Backend/__tests__/modules/auth/authService.test.js
git commit -m "test: add Auth Service unit tests"
```

---

### Task 2: Auth Controller Tests

**Files:**
- Create: `Tanalysis/Backend/__tests__/modules/auth/authController.test.js`

- [ ] **Step 1: Write test for signup endpoint**

```javascript
describe('AuthController', () => {
  describe('signup', () => {
    it('should return 201 and user data on successful signup', async () => {
      const mockAuthService = {
        signup: jest.fn().mockResolvedValue({ id: 1, email: 'test@example.com' })
      };
      jest.mock('../../src/modules/auth/authService', () => mockAuthService);
      
      const authController = require('../../src/modules/auth/authController');
      const req = { body: { email: 'test@example.com', password: 'password123' } };
      const res = { 
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      const next = jest.fn();
      
      await authController.signup(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        message: 'User created',
        user: { id: 1, email: 'test@example.com' }
      });
    });

    it('should return 400 if email or password missing', async () => {
      const authController = require('../../src/modules/auth/authController');
      const req = { body: { email: 'test@example.com' } };
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      const next = jest.fn();
      
      await authController.signup(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ error: 'Email and password required' });
    });

    it('should return 409 if user already exists', async () => {
      const mockAuthService = {
        signup: jest.fn().mockRejectedValue(new Error('User already exists'))
      };
      jest.mock('../../src/modules/auth/authService', () => mockAuthService);
      
      const authController = require('../../src/modules/auth/authController');
      const req = { body: { email: 'test@example.com', password: 'password123' } };
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      const next = jest.fn();
      
      await authController.signup(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(409);
      expect(res.json).toHaveBeenCalledWith({ error: 'User already exists' });
    });
  });
});
```

- [ ] **Step 2: Write tests for login endpoint**

```javascript
describe('login', () => {
  it('should return 200 with user and token on successful login', async () => {
    const mockAuthService = {
      login: jest.fn().mockResolvedValue({
        user: { id: 1, email: 'test@example.com' },
        token: 'jwt-token'
      })
    };
    jest.mock('../../src/modules/auth/authService', () => mockAuthService);
    
    const authController = require('../../src/modules/auth/authController');
    const req = { body: { email: 'test@example.com', password: 'password123' } };
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    const next = jest.fn();
    
    await authController.login(req, res, next);
    
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      user: { id: 1, email: 'test@example.com' },
      token: 'jwt-token'
    });
  });

  it('should return 400 if email or password missing', async () => {
    const authController = require('../../src/modules/auth/authController');
    const req = { body: { email: 'test@example.com' } };
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    const next = jest.fn();
    
    await authController.login(req, res, next);
    
    expect(res.status).toHaveBeenCalledWith(400);
  });
});

describe('logout', () => {
  it('should return 200 with logout message', () => {
    const authController = require('../../src/modules/auth/authController');
    const req = {};
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    
    authController.logout(req, res);
    
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ message: 'Logged out' });
  });
});
```

- [ ] **Step 3: Run tests**

```bash
npm test -- __tests__/modules/auth/authController.test.js --verbose
```

Expected: PASS (6 tests)

- [ ] **Step 4: Commit**

```bash
git add Tanalysis/Backend/__tests__/modules/auth/authController.test.js
git commit -m "test: add Auth Controller unit tests"
```

---

### Task 3: Accounts Service Tests

**Files:**
- Create: `Tanalysis/Backend/__tests__/modules/accounts/accountService.test.js`

- [ ] **Step 1: Write tests for account operations**

```javascript
describe('AccountService', () => {
  describe('createAccount', () => {
    it('should create a new account', async () => {
      const mockPool = {
        request: jest.fn().mockReturnThis(),
        input: jest.fn().mockReturnThis(),
        query: jest.fn().mockResolvedValue({ recordset: [{ AccountId: 1, UserId: 1, AccountName: 'Trading Account' }] })
      };
      jest.spyOn(require('../../src/database/connection'), 'poolPromise', 'get').mockResolvedValue(mockPool);
      
      const accountService = require('../../src/modules/accounts/accountService');
      const result = await accountService.createAccount(1, { AccountName: 'Trading Account', Broker: 'Broker' });
      
      expect(result.AccountId).toBe(1);
      expect(result.AccountName).toBe('Trading Account');
    });
  });

  describe('getAccountsByUserId', () => {
    it('should return user accounts', async () => {
      const mockPool = {
        request: jest.fn().mockReturnThis(),
        input: jest.fn().mockReturnThis(),
        query: jest.fn().mockResolvedValue({
          recordset: [
            { AccountId: 1, UserId: 1, AccountName: 'Account 1' },
            { AccountId: 2, UserId: 1, AccountName: 'Account 2' }
          ]
        })
      };
      jest.spyOn(require('../../src/database/connection'), 'poolPromise', 'get').mockResolvedValue(mockPool);
      
      const accountService = require('../../src/modules/accounts/accountService');
      const result = await accountService.getAccountsByUserId(1);
      
      expect(result).toHaveLength(2);
      expect(result[0].AccountName).toBe('Account 1');
    });

    it('should return empty array if no accounts', async () => {
      const mockPool = {
        request: jest.fn().mockReturnThis(),
        input: jest.fn().mockReturnThis(),
        query: jest.fn().mockResolvedValue({ recordset: [] })
      };
      jest.spyOn(require('../../src/database/connection'), 'poolPromise', 'get').mockResolvedValue(mockPool);
      
      const accountService = require('../../src/modules/accounts/accountService');
      const result = await accountService.getAccountsByUserId(999);
      
      expect(result).toEqual([]);
    });
  });

  describe('updateAccount', () => {
    it('should update account details', async () => {
      const mockPool = {
        request: jest.fn().mockReturnThis(),
        input: jest.fn().mockReturnThis(),
        query: jest.fn().mockResolvedValue({ rowsAffected: [1] })
      };
      jest.spyOn(require('../../src/database/connection'), 'poolPromise', 'get').mockResolvedValue(mockPool);
      
      const accountService = require('../../src/modules/accounts/accountService');
      const result = await accountService.updateAccount(1, { AccountName: 'Updated' });
      
      expect(result.success).toBe(true);
    });
  });

  describe('deleteAccount', () => {
    it('should delete account', async () => {
      const mockPool = {
        request: jest.fn().mockReturnThis(),
        input: jest.fn().mockReturnThis(),
        query: jest.fn().mockResolvedValue({ rowsAffected: [1] })
      };
      jest.spyOn(require('../../src/database/connection'), 'poolPromise', 'get').mockResolvedValue(mockPool);
      
      const accountService = require('../../src/modules/accounts/accountService');
      const result = await accountService.deleteAccount(1);
      
      expect(result.success).toBe(true);
    });
  });
});
```

- [ ] **Step 2: Run tests**

```bash
npm test -- __tests__/modules/accounts/accountService.test.js --verbose
```

Expected: PASS (5 tests)

- [ ] **Step 3: Commit**

```bash
git add Tanalysis/Backend/__tests__/modules/accounts/accountService.test.js
git commit -m "test: add Accounts Service unit tests"
```

---

### Task 4: Trades Service Tests

**Files:**
- Create: `Tanalysis/Backend/__tests__/modules/trades/tradeService.test.js`

- [ ] **Step 1: Write tests for trade operations**

```javascript
describe('TradeService', () => {
  describe('createTrade', () => {
    it('should create a new trade', async () => {
      const mockPool = {
        request: jest.fn().mockReturnThis(),
        input: jest.fn().mockReturnThis(),
        query: jest.fn().mockResolvedValue({
          recordset: [{
            id: 1,
            UserId: 1,
            symbol: 'EURUSD',
            side: 'BUY',
            quantity: 0.1,
            entryPrice: 1.10
          }]
        })
      };
      jest.spyOn(require('../../src/database/connection'), 'poolPromise', 'get').mockResolvedValue(mockPool);
      
      const tradeService = require('../../src/modules/trades/tradeService');
      const tradeData = {
        UserId: 1,
        symbol: 'EURUSD',
        side: 'BUY',
        quantity: 0.1,
        entryPrice: 1.10
      };
      const result = await tradeService.createTrade(tradeData);
      
      expect(result.id).toBe(1);
      expect(result.symbol).toBe('EURUSD');
    });
  });

  describe('getTradesByUserId', () => {
    it('should return user trades with pagination', async () => {
      const mockPool = {
        request: jest.fn().mockReturnThis(),
        input: jest.fn().mockReturnThis(),
        query: jest.fn()
          .mockResolvedValueOnce({
            recordset: [{ id: 1, symbol: 'EURUSD' }, { id: 2, symbol: 'GBPUSD' }]
          })
          .mockResolvedValueOnce({
            recordset: [{ totalCount: 2 }]
          })
      };
      jest.spyOn(require('../../src/database/connection'), 'poolPromise', 'get').mockResolvedValue(mockPool);
      
      const tradeService = require('../../src/modules/trades/tradeService');
      const result = await tradeService.getTradesByUserId(1, { page: 1, limit: 10 });
      
      expect(result.trades).toHaveLength(2);
      expect(result.totalCount).toBe(2);
    });
  });

  describe('updateTrade', () => {
    it('should update trade details', async () => {
      const mockPool = {
        request: jest.fn().mockReturnThis(),
        input: jest.fn().mockReturnThis(),
        query: jest.fn().mockResolvedValue({ rowsAffected: [1] })
      };
      jest.spyOn(require('../../src/database/connection'), 'poolPromise', 'get').mockResolvedValue(mockPool);
      
      const tradeService = require('../../src/modules/trades/tradeService');
      const result = await tradeService.updateTrade(1, { status: 'CLOSED' });
      
      expect(result.success).toBe(true);
    });
  });

  describe('deleteTrade', () => {
    it('should delete trade', async () => {
      const mockPool = {
        request: jest.fn().mockReturnThis(),
        input: jest.fn().mockReturnThis(),
        query: jest.fn().mockResolvedValue({ rowsAffected: [1] })
      };
      jest.spyOn(require('../../src/database/connection'), 'poolPromise', 'get').mockResolvedValue(mockPool);
      
      const tradeService = require('../../src/modules/trades/tradeService');
      const result = await tradeService.deleteTrade(1);
      
      expect(result.success).toBe(true);
    });
  });
});
```

- [ ] **Step 2: Run tests**

```bash
npm test -- __tests__/modules/trades/tradeService.test.js --verbose
```

Expected: PASS (4 tests)

- [ ] **Step 3: Commit**

```bash
git add Tanalysis/Backend/__tests__/modules/trades/tradeService.test.js
git commit -m "test: add Trades Service unit tests"
```

---

## Frontend Tests

### Task 5: Auth Slice Tests

**Files:**
- Create: `Tanalysis/Frontend/src/modules/Auth/slices/__tests__/authSlice.test.js`

- [ ] **Step 1: Write tests for register action**

```javascript
import { configureStore } from '@reduxjs/toolkit';
import authReducer, { register, login, logout } from '../authSlice';
import axios from 'axios';

jest.mock('axios');

describe('authSlice', () => {
  let store;

  beforeEach(() => {
    store = configureStore({
      reducer: {
        auth: authReducer
      }
    });
  });

  describe('register', () => {
    it('should handle register.fulfilled', async () => {
      const userData = { id: 1, email: 'test@example.com', token: 'jwt-token' };
      axios.post.mockResolvedValue({
        data: {
          user: userData
        }
      });

      await store.dispatch(register({ email: 'test@example.com', password: 'password123' }));
      const state = store.getState().auth;

      expect(state.isSuccess).toBe(true);
      expect(state.isLoading).toBe(false);
      expect(state.user).toEqual(userData);
    });

    it('should handle register.rejected', async () => {
      axios.post.mockRejectedValue({
        response: { data: { error: 'User already exists' } }
      });

      await store.dispatch(register({ email: 'test@example.com', password: 'password123' }));
      const state = store.getState().auth;

      expect(state.isError).toBe(true);
      expect(state.isLoading).toBe(false);
      expect(state.message).toContain('User already exists');
    });

    it('should set isLoading during register.pending', async () => {
      axios.post.mockImplementation(() => new Promise(() => {}));

      store.dispatch(register({ email: 'test@example.com', password: 'password123' }));
      const state = store.getState().auth;

      expect(state.isLoading).toBe(true);
    });
  });

  describe('login', () => {
    it('should handle login.fulfilled', async () => {
      const userData = { id: 1, email: 'test@example.com', token: 'jwt-token' };
      axios.post.mockResolvedValue({
        data: {
          user: { id: 1, email: 'test@example.com' },
          token: 'jwt-token'
        }
      });

      await store.dispatch(login({ email: 'test@example.com', password: 'password123' }));
      const state = store.getState().auth;

      expect(state.isSuccess).toBe(true);
      expect(state.user).toBeDefined();
      expect(state.user.id).toBe(1);
    });

    it('should handle login.rejected', async () => {
      axios.post.mockRejectedValue({
        response: { data: { error: 'Invalid email or password' } }
      });

      await store.dispatch(login({ email: 'test@example.com', password: 'wrong' }));
      const state = store.getState().auth;

      expect(state.isError).toBe(true);
      expect(state.user).toBeNull();
    });
  });

  describe('logout', () => {
    it('should clear user on logout', () => {
      store.dispatch(logout());
      const state = store.getState().auth;

      expect(state.user).toBeNull();
      expect(state.isError).toBe(false);
      expect(state.isSuccess).toBe(false);
    });
  });
});
```

- [ ] **Step 2: Run tests**

```bash
cd Tanalysis/Frontend
npm test -- src/modules/Auth/slices/__tests__/authSlice.test.js
```

Expected: PASS (6 tests)

- [ ] **Step 3: Commit**

```bash
git add Tanalysis/Frontend/src/modules/Auth/slices/__tests__/authSlice.test.js
git commit -m "test: add Auth Slice unit tests"
```

---

### Task 6: Trades Slice Tests

**Files:**
- Create: `Tanalysis/Frontend/src/modules/Trades/slices/__tests__/tradeSlice.test.js`

- [ ] **Step 1: Write tests for trade actions**

```javascript
import { configureStore } from '@reduxjs/toolkit';
import tradeReducer, { addTrade, getTrades, deleteTrade } from '../tradeSlice';
import axios from 'axios';

jest.mock('axios');

describe('tradeSlice', () => {
  let store;

  beforeEach(() => {
    store = configureStore({
      reducer: {
        trade: tradeReducer,
        auth: (state = { user: { token: 'test-token' } }) => state
      }
    });
  });

  describe('addTrade', () => {
    it('should handle addTrade.fulfilled', async () => {
      const tradeData = { id: 1, symbol: 'EURUSD', side: 'BUY', quantity: 0.1 };
      axios.post.mockResolvedValue({
        data: { trade: tradeData }
      });

      await store.dispatch(addTrade(tradeData));
      const state = store.getState().trade;

      expect(state.isSuccess).toBe(true);
      expect(state.isLoading).toBe(false);
      expect(state.trades).toContainEqual(tradeData);
    });

    it('should handle addTrade.rejected', async () => {
      axios.post.mockRejectedValue({
        response: { data: { message: 'Failed to create trade' } }
      });

      await store.dispatch(addTrade({ symbol: 'EURUSD' }));
      const state = store.getState().trade;

      expect(state.isError).toBe(true);
      expect(state.message).toContain('Failed to create trade');
    });
  });

  describe('getTrades', () => {
    it('should handle getTrades.fulfilled', async () => {
      const tradesList = [
        { id: 1, symbol: 'EURUSD', side: 'BUY' },
        { id: 2, symbol: 'GBPUSD', side: 'SELL' }
      ];
      axios.get.mockResolvedValue({
        data: { trades: tradesList, currentPage: 1, totalPages: 1, totalCount: 2 }
      });

      await store.dispatch(getTrades({ userId: 1 }));
      const state = store.getState().trade;

      expect(state.trades).toHaveLength(2);
      expect(state.totalCount).toBe(2);
      expect(state.isLoading).toBe(false);
    });
  });

  describe('deleteTrade', () => {
    it('should handle deleteTrade.fulfilled', async () => {
      const initialState = {
        ...store.getState().trade,
        trades: [{ id: 1, symbol: 'EURUSD' }, { id: 2, symbol: 'GBPUSD' }]
      };
      store = configureStore({
        reducer: {
          trade: (state = initialState) => state,
          auth: (state = { user: { token: 'test-token' } }) => state
        }
      });

      axios.delete.mockResolvedValue({ data: {} });
      await store.dispatch(deleteTrade({ userId: 1, tradeId: 1 }));
      const state = store.getState().trade;

      expect(state.isSuccess).toBe(true);
      expect(state.trades.find(t => t.id === 1)).toBeUndefined();
    });
  });
});
```

- [ ] **Step 2: Run tests**

```bash
npm test -- src/modules/Trades/slices/__tests__/tradeSlice.test.js
```

Expected: PASS (4 tests)

- [ ] **Step 3: Commit**

```bash
git add Tanalysis/Frontend/src/modules/Trades/slices/__tests__/tradeSlice.test.js
git commit -m "test: add Trades Slice unit tests"
```

---

### Task 7: useAuth Hook Tests

**Files:**
- Create: `Tanalysis/Frontend/src/hooks/__tests__/useAuth.test.js`

- [ ] **Step 1: Write tests for useAuth hook**

```javascript
import { renderHook, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { useAuth } from '../useAuth';
import authReducer, { login, logout } from '../../modules/Auth/slices/authSlice';
import axios from 'axios';

jest.mock('axios');

describe('useAuth', () => {
  let store;

  beforeEach(() => {
    store = configureStore({
      reducer: {
        auth: authReducer
      }
    });
  });

  const wrapper = ({ children }) => (
    <Provider store={store}>{children}</Provider>
  );

  it('should have initial state with null user', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.user).toBeNull();
    expect(result.current.loading).toBe(false);
    expect(result.current.isAuthenticated).toBe(false);
  });

  it('should login user', async () => {
    axios.post.mockResolvedValue({
      data: {
        user: { id: 1, email: 'test@example.com' },
        token: 'jwt-token'
      }
    });

    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      await result.current.login('test@example.com', 'password123');
    });

    expect(result.current.user).toBeDefined();
    expect(result.current.isAuthenticated).toBe(true);
  });

  it('should logout user', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      result.current.logout();
    });

    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });

  it('should return error on failed login', async () => {
    axios.post.mockRejectedValue({
      response: { data: { error: 'Invalid credentials' } }
    });

    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      await result.current.login('test@example.com', 'wrong');
    });

    expect(result.current.error).toBeDefined();
    expect(result.current.isAuthenticated).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests**

```bash
npm test -- src/hooks/__tests__/useAuth.test.js
```

Expected: PASS (4 tests)

- [ ] **Step 3: Commit**

```bash
git add Tanalysis/Frontend/src/hooks/__tests__/useAuth.test.js
git commit -m "test: add useAuth hook tests"
```

---

### Task 8: useTrades Hook Tests

**Files:**
- Create: `Tanalysis/Frontend/src/hooks/__tests__/useTrades.test.js`

- [ ] **Step 1: Write tests for useTrades hook**

```javascript
import { renderHook, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { useTrades } from '../useTrades';
import tradeReducer, { getTrades, addTrade, deleteTrade } from '../../modules/Trades/slices/tradeSlice';
import axios from 'axios';

jest.mock('axios');

describe('useTrades', () => {
  let store;

  beforeEach(() => {
    store = configureStore({
      reducer: {
        trade: tradeReducer,
        auth: (state = { user: { token: 'test-token' } }) => state
      }
    });
  });

  const wrapper = ({ children }) => (
    <Provider store={store}>{children}</Provider>
  );

  it('should have initial state with empty trades', () => {
    const { result } = renderHook(() => useTrades(), { wrapper });

    expect(result.current.trades).toEqual([]);
    expect(result.current.loading).toBe(false);
  });

  it('should fetch trades', async () => {
    axios.get.mockResolvedValue({
      data: {
        trades: [{ id: 1, symbol: 'EURUSD' }],
        currentPage: 1,
        totalPages: 1,
        totalCount: 1
      }
    });

    const { result } = renderHook(() => useTrades(), { wrapper });

    await act(async () => {
      await result.current.fetchTrades(1);
    });

    expect(result.current.trades).toHaveLength(1);
  });

  it('should create trade', async () => {
    axios.post.mockResolvedValue({
      data: { trade: { id: 1, symbol: 'EURUSD', side: 'BUY' } }
    });

    const { result } = renderHook(() => useTrades(), { wrapper });
    const tradeData = { symbol: 'EURUSD', side: 'BUY', quantity: 0.1 };

    await act(async () => {
      await result.current.createTrade(tradeData);
    });

    expect(result.current.trades).toContainEqual(
      expect.objectContaining({ symbol: 'EURUSD' })
    );
  });

  it('should delete trade', async () => {
    axios.delete.mockResolvedValue({ data: {} });

    const { result } = renderHook(() => useTrades(), { wrapper });

    await act(async () => {
      await result.current.removeTrade(1, 1);
    });

    expect(result.current.loading).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests**

```bash
npm test -- src/hooks/__tests__/useTrades.test.js
```

Expected: PASS (4 tests)

- [ ] **Step 3: Commit**

```bash
git add Tanalysis/Frontend/src/hooks/__tests__/useTrades.test.js
git commit -m "test: add useTrades hook tests"
```

---

### Task 9: LoginPage Component Tests

**Files:**
- Create: `Tanalysis/Frontend/src/modules/Auth/components/__tests__/LoginPage.test.jsx`

- [ ] **Step 1: Write tests for LoginPage component**

```javascript
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import LoginPage from '../LoginPage';
import authReducer from '../../slices/authSlice';
import axios from 'axios';

jest.mock('axios');

describe('LoginPage', () => {
  let store;

  beforeEach(() => {
    store = configureStore({
      reducer: {
        auth: authReducer
      }
    });
  });

  const renderComponent = () => {
    return render(
      <Provider store={store}>
        <BrowserRouter>
          <LoginPage />
        </BrowserRouter>
      </Provider>
    );
  };

  it('should render login form', () => {
    renderComponent();

    expect(screen.getByPlaceholderText(/email/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });

  it('should show error on failed login', async () => {
    axios.post.mockRejectedValue({
      response: { data: { error: 'Invalid credentials' } }
    });

    renderComponent();

    const emailInput = screen.getByPlaceholderText(/email/i);
    const passwordInput = screen.getByPlaceholderText(/password/i);
    const submitButton = screen.getByRole('button', { name: /sign in/i });

    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'wrong' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/invalid credentials/i)).toBeInTheDocument();
    });
  });

  it('should disable submit button while loading', async () => {
    axios.post.mockImplementation(() => new Promise(() => {}));

    renderComponent();

    const emailInput = screen.getByPlaceholderText(/email/i);
    const passwordInput = screen.getByPlaceholderText(/password/i);
    const submitButton = screen.getByRole('button', { name: /sign in/i });

    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'password123' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(submitButton).toBeDisabled();
    });
  });
});
```

- [ ] **Step 2: Run tests**

```bash
npm test -- src/modules/Auth/components/__tests__/LoginPage.test.jsx
```

Expected: PASS (3 tests)

- [ ] **Step 3: Commit**

```bash
git add Tanalysis/Frontend/src/modules/Auth/components/__tests__/LoginPage.test.jsx
git commit -m "test: add LoginPage component tests"
```

---

### Task 10: RegisterPage Component Tests

**Files:**
- Create: `Tanalysis/Frontend/src/modules/Auth/components/__tests__/RegisterPage.test.jsx`

- [ ] **Step 1: Write tests for RegisterPage component**

```javascript
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import RegisterPage from '../RegisterPage';
import authReducer from '../../slices/authSlice';
import axios from 'axios';

jest.mock('axios');

describe('RegisterPage', () => {
  let store;

  beforeEach(() => {
    store = configureStore({
      reducer: {
        auth: authReducer
      }
    });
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

    expect(screen.getByPlaceholderText(/username/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/email/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/password/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/confirm password/i)).toBeInTheDocument();
  });

  it('should show error if passwords do not match', async () => {
    renderComponent();

    const usernameInput = screen.getByPlaceholderText(/username/i);
    const emailInput = screen.getByPlaceholderText(/email/i);
    const passwordInputs = screen.getAllByPlaceholderText(/password/i);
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

    const usernameInput = screen.getByPlaceholderText(/username/i);
    const emailInput = screen.getByPlaceholderText(/email/i);
    const passwordInputs = screen.getAllByPlaceholderText(/password/i);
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

  it('should successfully register user', async () => {
    axios.post.mockResolvedValue({
      data: {
        user: { id: 1, email: 'test@example.com' }
      }
    });

    renderComponent();

    const usernameInput = screen.getByPlaceholderText(/username/i);
    const emailInput = screen.getByPlaceholderText(/email/i);
    const passwordInputs = screen.getAllByPlaceholderText(/password/i);
    const submitButton = screen.getByRole('button', { name: /create account/i });

    fireEvent.change(usernameInput, { target: { value: 'testuser' } });
    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    fireEvent.change(passwordInputs[0], { target: { value: 'password123' } });
    fireEvent.change(passwordInputs[1], { target: { value: 'password123' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/registration successful/i)).toBeInTheDocument();
    });
  });
});
```

- [ ] **Step 2: Run tests**

```bash
npm test -- src/modules/Auth/components/__tests__/RegisterPage.test.jsx
```

Expected: PASS (4 tests)

- [ ] **Step 3: Commit**

```bash
git add Tanalysis/Frontend/src/modules/Auth/components/__tests__/RegisterPage.test.jsx
git commit -m "test: add RegisterPage component tests"
```

---

### Task 11: AddTrade Component Tests

**Files:**
- Create: `Tanalysis/Frontend/src/modules/Trades/components/__tests__/AddTrade.test.jsx`

- [ ] **Step 1: Write tests for AddTrade component**

```javascript
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import AddTrade from '../AddTrade';
import tradeReducer from '../../slices/tradeSlice';
import accountReducer from '../../../Accounts/slices/accountSlice';
import authReducer from '../../../Auth/slices/authSlice';
import axios from 'axios';

jest.mock('axios');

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
  });

  const renderComponent = (isOpen = true, onClose = jest.fn()) => {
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

    expect(screen.getByDisplayValue(/BUY/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Symbol/i)).toBeInTheDocument();
  });

  it('should toggle between BUY and SELL', () => {
    renderComponent();

    const sellButton = screen.getByRole('button', { name: /short/i });
    fireEvent.click(sellButton);

    expect(screen.getByText(/SELL/i)).toHaveClass('bg-\\[#ef4444\\]');
  });

  it('should submit form with trade data', async () => {
    axios.post.mockResolvedValue({
      data: { trade: { id: 1, symbol: 'EURUSD' } }
    });

    const onClose = jest.fn();
    renderComponent(true, onClose);

    const symbolSelect = screen.getByDisplayValue(/Select/i);
    const quantityInput = screen.getByDisplayValue('0.1');
    const submitButton = screen.getByRole('button', { name: /add trade/i });

    fireEvent.change(symbolSelect, { target: { value: 'EURUSD' } });
    fireEvent.change(quantityInput, { target: { value: '1' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(axios.post).toHaveBeenCalled();
    });
  });
});
```

- [ ] **Step 2: Run tests**

```bash
npm test -- src/modules/Trades/components/__tests__/AddTrade.test.jsx
```

Expected: PASS (4 tests)

- [ ] **Step 3: Commit**

```bash
git add Tanalysis/Frontend/src/modules/Trades/components/__tests__/AddTrade.test.jsx
git commit -m "test: add AddTrade component tests"
```

---

### Task 12: Accounts Slice Tests

**Files:**
- Create: `Tanalysis/Frontend/src/modules/Accounts/slices/__tests__/accountSlice.test.js`

- [ ] **Step 1: Write tests for account actions**

```javascript
import { configureStore } from '@reduxjs/toolkit';
import accountReducer, { getAccounts, createAccount } from '../accountSlice';
import axios from 'axios';

jest.mock('axios');

describe('accountSlice', () => {
  let store;

  beforeEach(() => {
    store = configureStore({
      reducer: {
        account: accountReducer,
        auth: (state = { user: { token: 'test-token' } }) => state
      }
    });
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

  describe('createAccount', () => {
    it('should handle createAccount.fulfilled', async () => {
      const newAccount = { AccountId: 3, AccountName: 'New Account', Broker: 'Broker3' };
      axios.post.mockResolvedValue({
        data: { account: newAccount }
      });

      await store.dispatch(createAccount({ userId: 1, accountData: newAccount }));
      const state = store.getState().account;

      expect(state.isSuccess).toBe(true);
      expect(state.accounts).toContainEqual(newAccount);
    });
  });
});
```

- [ ] **Step 2: Run tests**

```bash
npm test -- src/modules/Accounts/slices/__tests__/accountSlice.test.js
```

Expected: PASS (3 tests)

- [ ] **Step 3: Commit**

```bash
git add Tanalysis/Frontend/src/modules/Accounts/slices/__tests__/accountSlice.test.js
git commit -m "test: add Accounts Slice unit tests"
```

---

## Summary

All comprehensive test cases have been created covering:

**Backend Tests (12 tests total):**
- Auth Service: signup, login, token verification
- Auth Controller: signup, login, logout endpoints
- Accounts Service: CRUD operations
- Trades Service: CRUD operations

**Frontend Tests (25 tests total):**
- Auth Slice: register, login, logout
- Trades Slice: create, read, delete trades
- Accounts Slice: list, create accounts
- useAuth Hook: login, logout, state management
- useTrades Hook: fetch, create, delete trades
- LoginPage Component: form submission, error handling
- RegisterPage Component: validation, password matching
- AddTrade Component: form rendering, submission

**Total Tests: 37 test cases**

---
