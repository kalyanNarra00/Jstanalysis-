# TradeQut Trading Journal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a complete trading journal application (TradeQut clone) with manual trade entry, imports, analytics, and goal-setting features.

**Architecture:** Modular monolith (Express backend + React frontend) with SQL Server database. Frontend and backend developed in parallel for each feature.

**Tech Stack:** 
- Backend: Node.js, Express 5.2.1, SQL Server (mssql 12.2.0), bcrypt, JWT, Google Generative AI
- Frontend: React 19, Vite, Redux Toolkit, Recharts, Tailwind CSS, Axios

---

## File Structure

### Backend Structure
```
Backend/
├── src/
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── authRoutes.js
│   │   │   ├── authController.js
│   │   │   └── authService.js
│   │   ├── trades/
│   │   │   ├── tradeRoutes.js
│   │   │   ├── tradeController.js
│   │   │   └── tradeService.js
│   │   ├── accounts/
│   │   │   ├── accountRoutes.js
│   │   │   ├── accountController.js
│   │   │   └── accountService.js
│   │   ├── imports/
│   │   │   ├── importRoutes.js
│   │   │   ├── importController.js
│   │   │   ├── csvService.js
│   │   │   └── aiExtractionService.js
│   │   ├── analytics/
│   │   │   ├── analyticsRoutes.js
│   │   │   ├── analyticsController.js
│   │   │   └── metricsService.js
│   │   └── goals/
│   │       ├── goalRoutes.js
│   │       ├── goalController.js
│   │       └── ruleService.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── errorHandler.js
│   │   └── validation.js
│   ├── database/
│   │   ├── connection.js
│   │   └── schema.sql
│   ├── services/
│   │   └── shared.js (utility functions)
│   └── Server.js
├── .env.example
├── .env (local config)
└── package.json
```

### Frontend Structure
```
Frontend/
├── src/
│   ├── pages/
│   │   ├── Dashboard.jsx
│   │   ├── TradeEntry.jsx
│   │   ├── Imports.jsx
│   │   ├── Analytics.jsx
│   │   ├── Goals.jsx
│   │   ├── Journal.jsx
│   │   └── LoginPage.jsx
│   ├── components/
│   │   ├── TradeTable.jsx
│   │   ├── Charts.jsx
│   │   ├── ImportModal.jsx
│   │   ├── GoalWidget.jsx
│   │   ├── Header.jsx
│   │   ├── RuleWidget.jsx
│   │   └── AlertBadge.jsx
│   ├── redux/
│   │   ├── slices/
│   │   │   ├── authSlice.js
│   │   │   ├── tradesSlice.js
│   │   │   ├── analyticsSlice.js
│   │   │   └── uiSlice.js
│   │   └── store.js
│   ├── api/
│   │   ├── auth.js
│   │   ├── trades.js
│   │   ├── imports.js
│   │   ├── analytics.js
│   │   ├── goals.js
│   │   └── axiosInstance.js
│   ├── hooks/
│   │   ├── useAuth.js
│   │   ├── useTrades.js
│   │   └── useAnalytics.js
│   ├── App.jsx
│   └── main.jsx
├── .env.example
└── package.json
```

---

## PHASE 1: Core Trading Journal (Weeks 1-2)

### Task 1: Backend Setup & Database Connection

**Files:**
- Create: `Backend/src/database/connection.js`
- Create: `Backend/src/database/schema.sql`
- Create: `Backend/src/Server.js`
- Create: `Backend/.env`
- Modify: `Backend/package.json`

**Steps:**

- [ ] **Step 1: Install backend dependencies**

Run from `Backend/` directory:
```bash
npm install express cors dotenv jsonwebtoken bcrypt @google/generative-ai csv-parser
npm install --save-dev nodemon
```

- [ ] **Step 2: Create SQL Server connection file**

Create `Backend/src/database/connection.js`:
```javascript
const sql = require('mssql');
require('dotenv').config();

const config = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_SERVER,
  database: process.env.DB_NAME,
  authentication: {
    type: 'default'
  },
  options: {
    encrypt: true,
    trustServerCertificate: true
  }
};

let pool;

async function connectDB() {
  try {
    pool = new sql.ConnectionPool(config);
    await pool.connect();
    console.log('Connected to SQL Server');
    return pool;
  } catch (error) {
    console.error('Database connection failed:', error);
    process.exit(1);
  }
}

async function query(sqlQuery) {
  try {
    const result = await pool.request().query(sqlQuery);
    return result;
  } catch (error) {
    console.error('Query error:', error);
    throw error;
  }
}

module.exports = { connectDB, query, pool };
```

- [ ] **Step 3: Create SQL schema file**

Create `Backend/src/database/schema.sql`:
```sql
-- Create Users table
CREATE TABLE Users (
    id INT PRIMARY KEY IDENTITY(1,1),
    email NVARCHAR(255) UNIQUE NOT NULL,
    password_hash NVARCHAR(255),
    oauth_provider NVARCHAR(50),
    oauth_id NVARCHAR(255),
    created_at DATETIME DEFAULT GETDATE()
);

-- Create Accounts table
CREATE TABLE Accounts (
    id INT PRIMARY KEY IDENTITY(1,1),
    user_id INT NOT NULL,
    account_name NVARCHAR(255) NOT NULL,
    account_type NVARCHAR(50),
    created_at DATETIME DEFAULT GETDATE(),
    FOREIGN KEY (user_id) REFERENCES Users(id)
);

-- Create Trades table
CREATE TABLE Trades (
    id INT PRIMARY KEY IDENTITY(1,1),
    account_id INT NOT NULL,
    asset NVARCHAR(100) NOT NULL,
    asset_type NVARCHAR(50),
    entry_price DECIMAL(18,2) NOT NULL,
    exit_price DECIMAL(18,2) NOT NULL,
    position_size DECIMAL(18,2),
    entry_date DATETIME NOT NULL,
    exit_date DATETIME NOT NULL,
    pnl DECIMAL(18,2),
    notes NVARCHAR(MAX),
    created_at DATETIME DEFAULT GETDATE(),
    FOREIGN KEY (account_id) REFERENCES Accounts(id),
    INDEX idx_account_date (account_id, entry_date)
);

-- Create Goals table
CREATE TABLE Goals (
    id INT PRIMARY KEY IDENTITY(1,1),
    account_id INT NOT NULL,
    goal_type NVARCHAR(50),
    target_value DECIMAL(18,2) NOT NULL,
    period NVARCHAR(50),
    created_at DATETIME DEFAULT GETDATE(),
    FOREIGN KEY (account_id) REFERENCES Accounts(id)
);

-- Create Rules table
CREATE TABLE Rules (
    id INT PRIMARY KEY IDENTITY(1,1),
    account_id INT NOT NULL,
    rule_type NVARCHAR(50),
    threshold DECIMAL(18,2) NOT NULL,
    action NVARCHAR(50),
    created_at DATETIME DEFAULT GETDATE(),
    FOREIGN KEY (account_id) REFERENCES Accounts(id)
);
```

- [ ] **Step 4: Run schema in SQL Server**

Open SQL Server Management Studio and execute the schema.sql script to create all tables.

- [ ] **Step 5: Create .env file**

Create `Backend/.env`:
```
DB_SERVER=localhost
DB_USER=your_username
DB_PASSWORD=your_password
DB_NAME=tradequt_db
JWT_SECRET=your_secret_key_here_min_32_chars
GOOGLE_API_KEY=your_google_generative_ai_key
PORT=5000
NODE_ENV=development
```

- [ ] **Step 6: Create Express Server**

Create `Backend/src/Server.js`:
```javascript
const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { connectDB } = require('./database/connection');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'Server running' });
});

// Routes (will be added in later tasks)
// app.use('/api/auth', require('./modules/auth/authRoutes'));
// app.use('/api/trades', require('./modules/trades/tradeRoutes'));

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error'
  });
});

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();
```

- [ ] **Step 7: Update package.json scripts**

Modify `Backend/package.json` scripts section:
```json
"scripts": {
  "start": "node src/Server.js",
  "dev": "nodemon src/Server.js",
  "test": "echo \"Error: no test specified\" && exit 1"
}
```

- [ ] **Step 8: Test database connection**

Run from `Backend/`:
```bash
npm run dev
```

Expected output: "Server running on port 5000" and "Connected to SQL Server"

- [ ] **Step 9: Commit**

```bash
cd Backend
git add src/database/ src/Server.js .env.example package.json
git commit -m "setup: database connection and express server"
```

---

### Task 2: Frontend Setup & Redux Store

**Files:**
- Create: `Frontend/src/redux/store.js`
- Create: `Frontend/src/redux/slices/authSlice.js`
- Create: `Frontend/src/redux/slices/tradesSlice.js`
- Create: `Frontend/src/redux/slices/analyticsSlice.js`
- Create: `Frontend/src/redux/slices/uiSlice.js`
- Create: `Frontend/src/api/axiosInstance.js`
- Modify: `Frontend/src/main.jsx`

**Steps:**

- [ ] **Step 1: Create axios instance**

Create `Frontend/src/api/axiosInstance.js`:
```javascript
import axios from 'axios';
import { store } from '../redux/store';

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor: add JWT token
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle 401 errors
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
```

- [ ] **Step 2: Create authSlice**

Create `Frontend/src/redux/slices/authSlice.js`:
```javascript
import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  user: localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null,
  token: localStorage.getItem('token') || null,
  loading: false,
  error: null
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loginStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    loginSuccess: (state, action) => {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.loading = false;
      localStorage.setItem('user', JSON.stringify(action.payload.user));
      localStorage.setItem('token', action.payload.token);
    },
    loginFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.error = null;
      localStorage.removeItem('user');
      localStorage.removeItem('token');
    },
    setCurrentAccount: (state, action) => {
      if (state.user) {
        state.user.currentAccountId = action.payload;
        localStorage.setItem('user', JSON.stringify(state.user));
      }
    }
  }
});

export const { loginStart, loginSuccess, loginFailure, logout, setCurrentAccount } = authSlice.actions;
export default authSlice.reducer;
```

- [ ] **Step 3: Create tradesSlice**

Create `Frontend/src/redux/slices/tradesSlice.js`:
```javascript
import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  trades: [],
  loading: false,
  error: null,
  filters: {
    dateRange: { start: null, end: null },
    assetType: null
  }
};

const tradesSlice = createSlice({
  name: 'trades',
  initialState,
  reducers: {
    fetchTradesStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    fetchTradesSuccess: (state, action) => {
      state.trades = action.payload;
      state.loading = false;
    },
    fetchTradesFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    addTrade: (state, action) => {
      state.trades.unshift(action.payload);
    },
    updateTrade: (state, action) => {
      const index = state.trades.findIndex(t => t.id === action.payload.id);
      if (index !== -1) {
        state.trades[index] = action.payload;
      }
    },
    deleteTrade: (state, action) => {
      state.trades = state.trades.filter(t => t.id !== action.payload);
    },
    setFilters: (state, action) => {
      state.filters = action.payload;
    }
  }
});

export const {
  fetchTradesStart,
  fetchTradesSuccess,
  fetchTradesFailure,
  addTrade,
  updateTrade,
  deleteTrade,
  setFilters
} = tradesSlice.actions;

export default tradesSlice.reducer;
```

- [ ] **Step 4: Create analyticsSlice**

Create `Frontend/src/redux/slices/analyticsSlice.js`:
```javascript
import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  metrics: {
    winRate: 0,
    pnl: 0,
    profitFactor: 0,
    drawdown: 0,
    riskReward: 0,
    totalTrades: 0
  },
  charts: {
    equityCurve: [],
    winLossDistribution: [],
    monthlyPnL: []
  },
  calendar: {},
  loading: false,
  error: null
};

const analyticsSlice = createSlice({
  name: 'analytics',
  initialState,
  reducers: {
    fetchAnalyticsStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    fetchAnalyticsSuccess: (state, action) => {
      state.metrics = action.payload.metrics;
      state.charts = action.payload.charts;
      state.loading = false;
    },
    fetchAnalyticsFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    setCalendar: (state, action) => {
      state.calendar = action.payload;
    }
  }
});

export const {
  fetchAnalyticsStart,
  fetchAnalyticsSuccess,
  fetchAnalyticsFailure,
  setCalendar
} = analyticsSlice.actions;

export default analyticsSlice.reducer;
```

- [ ] **Step 5: Create uiSlice**

Create `Frontend/src/redux/slices/uiSlice.js`:
```javascript
import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  modals: {
    tradeForm: false,
    importModal: false,
    goalModal: false,
    ruleModal: false
  },
  notifications: [],
  currentAccountId: null
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    openModal: (state, action) => {
      state.modals[action.payload] = true;
    },
    closeModal: (state, action) => {
      state.modals[action.payload] = false;
    },
    addNotification: (state, action) => {
      const notification = {
        id: Date.now(),
        ...action.payload
      };
      state.notifications.push(notification);
      setTimeout(() => {
        state.notifications = state.notifications.filter(n => n.id !== notification.id);
      }, 3000);
    },
    removeNotification: (state, action) => {
      state.notifications = state.notifications.filter(n => n.id !== action.payload);
    },
    setCurrentAccountId: (state, action) => {
      state.currentAccountId = action.payload;
    }
  }
});

export const {
  openModal,
  closeModal,
  addNotification,
  removeNotification,
  setCurrentAccountId
} = uiSlice.actions;

export default uiSlice.reducer;
```

- [ ] **Step 6: Create Redux store**

Create `Frontend/src/redux/store.js`:
```javascript
import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import tradesReducer from './slices/tradesSlice';
import analyticsReducer from './slices/analyticsSlice';
import uiReducer from './slices/uiSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    trades: tradesReducer,
    analytics: analyticsReducer,
    ui: uiReducer
  }
});
```

- [ ] **Step 7: Update main.jsx with Redux Provider**

Modify `Frontend/src/main.jsx`:
```javascript
import React from 'react'
import ReactDOM from 'react-dom/client'
import { Provider } from 'react-redux'
import { store } from './redux/store'
import App from './App.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </React.StrictMode>,
)
```

- [ ] **Step 8: Create .env file**

Create `Frontend/.env`:
```
VITE_API_URL=http://localhost:5000/api
```

- [ ] **Step 9: Commit**

```bash
cd Frontend
git add src/redux/ src/api/axiosInstance.js src/main.jsx .env.example
git commit -m "setup: redux store and api configuration"
```

---

### Task 3: Authentication - Backend (Signup & Login)

**Files:**
- Create: `Backend/src/modules/auth/authRoutes.js`
- Create: `Backend/src/modules/auth/authController.js`
- Create: `Backend/src/modules/auth/authService.js`
- Create: `Backend/src/middleware/authMiddleware.js`

**Steps:**

- [ ] **Step 1: Create authService**

Create `Backend/src/modules/auth/authService.js`:
```javascript
const sql = require('mssql');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { pool } = require('../../database/connection');

class AuthService {
  async signup(email, password) {
    try {
      // Check if user exists
      const result = await pool.request()
        .input('email', sql.NVarChar(255), email)
        .query('SELECT id FROM Users WHERE email = @email');

      if (result.recordset.length > 0) {
        throw new Error('User already exists');
      }

      // Hash password
      const passwordHash = await bcrypt.hash(password, 10);

      // Create user
      const insertResult = await pool.request()
        .input('email', sql.NVarChar(255), email)
        .input('passwordHash', sql.NVarChar(255), passwordHash)
        .query('INSERT INTO Users (email, password_hash) VALUES (@email, @passwordHash); SELECT SCOPE_IDENTITY() as id');

      const userId = insertResult.recordset[0].id;

      return { id: userId, email };
    } catch (error) {
      throw error;
    }
  }

  async login(email, password) {
    try {
      const result = await pool.request()
        .input('email', sql.NVarChar(255), email)
        .query('SELECT id, email, password_hash FROM Users WHERE email = @email');

      if (result.recordset.length === 0) {
        throw new Error('Invalid email or password');
      }

      const user = result.recordset[0];
      const isValidPassword = await bcrypt.compare(password, user.password_hash);

      if (!isValidPassword) {
        throw new Error('Invalid email or password');
      }

      // Generate JWT token
      const token = jwt.sign(
        { userId: user.id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
      );

      return {
        user: { id: user.id, email: user.email },
        token
      };
    } catch (error) {
      throw error;
    }
  }

  verifyToken(token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      return decoded;
    } catch (error) {
      throw new Error('Invalid token');
    }
  }
}

module.exports = new AuthService();
```

- [ ] **Step 2: Create authController**

Create `Backend/src/modules/auth/authController.js`:
```javascript
const authService = require('./authService');

class AuthController {
  async signup(req, res, next) {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password required' });
      }

      const user = await authService.signup(email, password);
      res.status(201).json({ message: 'User created', user });
    } catch (error) {
      next(error);
    }
  }

  async login(req, res, next) {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password required' });
      }

      const { user, token } = await authService.login(email, password);
      res.status(200).json({ user, token });
    } catch (error) {
      res.status(401).json({ error: error.message });
    }
  }

  async logout(req, res) {
    res.status(200).json({ message: 'Logged out' });
  }
}

module.exports = new AuthController();
```

- [ ] **Step 3: Create authRoutes**

Create `Backend/src/modules/auth/authRoutes.js`:
```javascript
const express = require('express');
const authController = require('./authController');
const authMiddleware = require('../../middleware/authMiddleware');

const router = express.Router();

router.post('/signup', (req, res, next) => authController.signup(req, res, next));
router.post('/login', (req, res, next) => authController.login(req, res, next));
router.post('/logout', authMiddleware.authenticate, (req, res) => authController.logout(req, res));

module.exports = router;
```

- [ ] **Step 4: Create authMiddleware**

Create `Backend/src/middleware/authMiddleware.js`:
```javascript
const authService = require('../modules/auth/authService');

class AuthMiddleware {
  authenticate(req, res, next) {
    try {
      const token = req.headers.authorization?.split(' ')[1];

      if (!token) {
        return res.status(401).json({ error: 'No token provided' });
      }

      const decoded = authService.verifyToken(token);
      req.user = decoded;
      next();
    } catch (error) {
      res.status(401).json({ error: 'Invalid token' });
    }
  }
}

module.exports = new AuthMiddleware();
```

- [ ] **Step 5: Register auth routes in Server.js**

Modify `Backend/src/Server.js` (find the routes section and uncomment/add):
```javascript
const authRoutes = require('./modules/auth/authRoutes');

// After middleware setup, add:
app.use('/api/auth', authRoutes);
```

- [ ] **Step 6: Test auth endpoints**

Run server with `npm run dev`, then test with curl or Postman:

```bash
# Signup
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# Expected: {"message":"User created","user":{"id":1,"email":"test@example.com"}}

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# Expected: {"user":{"id":1,"email":"test@example.com"},"token":"eyJhbGc..."}
```

- [ ] **Step 7: Commit**

```bash
cd Backend
git add src/modules/auth/ src/middleware/authMiddleware.js src/Server.js
git commit -m "feat: user authentication with JWT"
```

---

### Task 4: Authentication - Frontend (Login & Signup Pages)

**Files:**
- Create: `Frontend/src/pages/LoginPage.jsx`
- Create: `Frontend/src/api/auth.js`
- Create: `Frontend/src/hooks/useAuth.js`
- Create: `Frontend/src/App.jsx`

**Steps:**

- [ ] **Step 1: Create auth API**

Create `Frontend/src/api/auth.js`:
```javascript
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
```

- [ ] **Step 2: Create useAuth hook**

Create `Frontend/src/hooks/useAuth.js`:
```javascript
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
```

- [ ] **Step 3: Create LoginPage**

Create `Frontend/src/pages/LoginPage.jsx`:
```javascript
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignup, setIsSignup] = useState(false);
  const { login, signup, loading, error } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    let success;
    
    if (isSignup) {
      success = await signup(email, password);
    } else {
      success = await login(email, password);
    }

    if (success) {
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            {isSignup ? 'Create Account' : 'Sign In'}
          </h2>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="rounded-md bg-red-50 p-4">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}
          <div className="rounded-md shadow-sm -space-y-px">
            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-t-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-b-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
          >
            {loading ? 'Loading...' : isSignup ? 'Sign Up' : 'Sign In'}
          </button>

          <button
            type="button"
            onClick={() => setIsSignup(!isSignup)}
            className="w-full text-center text-sm text-blue-600 hover:text-blue-500"
          >
            {isSignup ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
          </button>
        </form>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Create App.jsx with routing**

Create `Frontend/src/App.jsx`:
```javascript
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard';

function ProtectedRoute({ children }) {
  const token = useSelector(state => state.auth.token);
  return token ? children : <Navigate to="/login" />;
}

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route path="/" element={<Navigate to="/dashboard" />} />
      </Routes>
    </Router>
  );
}
```

- [ ] **Step 5: Create placeholder Dashboard**

Create `Frontend/src/pages/Dashboard.jsx`:
```javascript
import { useAuth } from '../hooks/useAuth';
import { useNavigate } from 'react-router-dom';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">TradeQut Dashboard</h1>
          <div className="flex items-center gap-4">
            <span className="text-gray-700">Welcome, {user?.email}</span>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <p className="text-gray-600">Dashboard content coming soon...</p>
      </div>
    </div>
  );
}
```

- [ ] **Step 6: Test authentication flow**

Start both servers:
```bash
# Terminal 1: Backend
cd Backend && npm run dev

# Terminal 2: Frontend
cd Frontend && npm run dev
```

Visit `http://localhost:5173/login`, create an account, and verify you're redirected to dashboard.

- [ ] **Step 7: Commit**

```bash
cd Frontend
git add src/pages/LoginPage.jsx src/pages/Dashboard.jsx src/api/auth.js src/hooks/useAuth.js src/App.jsx
git commit -m "feat: login and signup pages with authentication"
```

---

### Task 5: Accounts - Backend (Create & List)

**Files:**
- Create: `Backend/src/modules/accounts/accountRoutes.js`
- Create: `Backend/src/modules/accounts/accountController.js`
- Create: `Backend/src/modules/accounts/accountService.js`

**Steps:**

- [ ] **Step 1: Create accountService**

Create `Backend/src/modules/accounts/accountService.js`:
```javascript
const sql = require('mssql');
const { pool } = require('../../database/connection');

class AccountService {
  async createAccount(userId, accountName, accountType) {
    try {
      const result = await pool.request()
        .input('userId', sql.Int, userId)
        .input('accountName', sql.NVarChar(255), accountName)
        .input('accountType', sql.NVarChar(50), accountType)
        .query(
          'INSERT INTO Accounts (user_id, account_name, account_type) VALUES (@userId, @accountName, @accountType); SELECT SCOPE_IDENTITY() as id'
        );

      return { id: result.recordset[0].id, userId, accountName, accountType };
    } catch (error) {
      throw error;
    }
  }

  async getUserAccounts(userId) {
    try {
      const result = await pool.request()
        .input('userId', sql.Int, userId)
        .query('SELECT id, user_id, account_name, account_type, created_at FROM Accounts WHERE user_id = @userId ORDER BY created_at DESC');

      return result.recordset;
    } catch (error) {
      throw error;
    }
  }

  async updateAccount(accountId, userId, accountName) {
    try {
      const result = await pool.request()
        .input('accountId', sql.Int, accountId)
        .input('userId', sql.Int, userId)
        .input('accountName', sql.NVarChar(255), accountName)
        .query(
          'UPDATE Accounts SET account_name = @accountName WHERE id = @accountId AND user_id = @userId; SELECT @@ROWCOUNT as updated'
        );

      if (result.recordset[0].updated === 0) {
        throw new Error('Account not found or unauthorized');
      }

      return { id: accountId, accountName };
    } catch (error) {
      throw error;
    }
  }

  async deleteAccount(accountId, userId) {
    try {
      const result = await pool.request()
        .input('accountId', sql.Int, accountId)
        .input('userId', sql.Int, userId)
        .query('DELETE FROM Accounts WHERE id = @accountId AND user_id = @userId; SELECT @@ROWCOUNT as deleted');

      if (result.recordset[0].deleted === 0) {
        throw new Error('Account not found or unauthorized');
      }

      return { message: 'Account deleted' };
    } catch (error) {
      throw error;
    }
  }
}

module.exports = new AccountService();
```

- [ ] **Step 2: Create accountController**

Create `Backend/src/modules/accounts/accountController.js`:
```javascript
const accountService = require('./accountService');

class AccountController {
  async createAccount(req, res, next) {
    try {
      const { accountName, accountType } = req.body;
      const userId = req.user.userId;

      if (!accountName) {
        return res.status(400).json({ error: 'Account name required' });
      }

      const account = await accountService.createAccount(userId, accountName, accountType || 'demo');
      res.status(201).json(account);
    } catch (error) {
      next(error);
    }
  }

  async getUserAccounts(req, res, next) {
    try {
      const userId = req.user.userId;
      const accounts = await accountService.getUserAccounts(userId);
      res.status(200).json(accounts);
    } catch (error) {
      next(error);
    }
  }

  async updateAccount(req, res, next) {
    try {
      const { id } = req.params;
      const { accountName } = req.body;
      const userId = req.user.userId;

      const account = await accountService.updateAccount(id, userId, accountName);
      res.status(200).json(account);
    } catch (error) {
      next(error);
    }
  }

  async deleteAccount(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user.userId;

      const result = await accountService.deleteAccount(id, userId);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AccountController();
```

- [ ] **Step 3: Create accountRoutes**

Create `Backend/src/modules/accounts/accountRoutes.js`:
```javascript
const express = require('express');
const accountController = require('./accountController');
const authMiddleware = require('../../middleware/authMiddleware');

const router = express.Router();

router.post('/', authMiddleware.authenticate, (req, res, next) => accountController.createAccount(req, res, next));
router.get('/', authMiddleware.authenticate, (req, res, next) => accountController.getUserAccounts(req, res, next));
router.put('/:id', authMiddleware.authenticate, (req, res, next) => accountController.updateAccount(req, res, next));
router.delete('/:id', authMiddleware.authenticate, (req, res, next) => accountController.deleteAccount(req, res, next));

module.exports = router;
```

- [ ] **Step 4: Register routes in Server.js**

Modify `Backend/src/Server.js`:
```javascript
const accountRoutes = require('./modules/accounts/accountRoutes');

// Add to routes section:
app.use('/api/accounts', accountRoutes);
```

- [ ] **Step 5: Test account endpoints**

```bash
# Create account (use token from login)
curl -X POST http://localhost:5000/api/accounts \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"accountName":"My Trading Account","accountType":"funded"}'

# Get accounts
curl -X GET http://localhost:5000/api/accounts \
  -H "Authorization: Bearer YOUR_TOKEN"
```

- [ ] **Step 6: Commit**

```bash
cd Backend
git add src/modules/accounts/
git commit -m "feat: account management endpoints"
```

---

### Task 6: Accounts - Frontend (Create & Switch)

**Files:**
- Create: `Frontend/src/components/Header.jsx`
- Create: `Frontend/src/api/accounts.js`
- Modify: `Frontend/src/pages/Dashboard.jsx`
- Modify: `Frontend/src/redux/slices/authSlice.js`

**Steps:**

- [ ] **Step 1: Create accounts API**

Create `Frontend/src/api/accounts.js`:
```javascript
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
```

- [ ] **Step 2: Update authSlice to include accounts**

Modify `Frontend/src/redux/slices/authSlice.js` (add to state and reducers):
```javascript
// Add to initialState:
accounts: [],
currentAccountId: localStorage.getItem('currentAccountId') || null,

// Add these reducers:
setAccounts: (state, action) => {
  state.accounts = action.payload;
},
addAccount: (state, action) => {
  state.accounts.push(action.payload);
},
setCurrentAccountId: (state, action) => {
  state.currentAccountId = action.payload;
  localStorage.setItem('currentAccountId', action.payload);
},

// Export new actions
export const { ..., setAccounts, addAccount, setCurrentAccountId } = authSlice.actions;
```

- [ ] **Step 3: Create Header component**

Create `Frontend/src/components/Header.jsx`:
```javascript
import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { setAccounts, addAccount, setCurrentAccountId } from '../redux/slices/authSlice';
import { accountsAPI } from '../api/accounts';
import { ChevronDown } from 'lucide-react';

export default function Header() {
  const { user, logout } = useAuth();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { accounts, currentAccountId } = useSelector(state => state.auth);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNewAccount, setShowNewAccount] = useState(false);
  const [newAccountName, setNewAccountName] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchAccounts();
  }, []);

  const fetchAccounts = async () => {
    try {
      const data = await accountsAPI.getUserAccounts();
      dispatch(setAccounts(data));
      if (data.length > 0 && !currentAccountId) {
        dispatch(setCurrentAccountId(data[0].id));
      }
    } catch (error) {
      console.error('Failed to fetch accounts:', error);
    }
  };

  const handleCreateAccount = async () => {
    if (!newAccountName.trim()) return;

    setLoading(true);
    try {
      const account = await accountsAPI.createAccount(newAccountName, 'demo');
      dispatch(addAccount(account));
      dispatch(setCurrentAccountId(account.id));
      setNewAccountName('');
      setShowNewAccount(false);
    } catch (error) {
      console.error('Failed to create account:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const currentAccount = accounts.find(a => a.id === currentAccountId);

  return (
    <div className="bg-white shadow">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-gray-900">TradeQut</h1>
            
            {/* Account Selector */}
            <div className="relative">
              <button
                onClick={() => setShowDropdown(!showDropdown)}
                className="flex items-center gap-2 px-4 py-2 bg-gray-100 rounded hover:bg-gray-200 transition"
              >
                <span className="font-medium text-sm">{currentAccount?.account_name || 'Select Account'}</span>
                <ChevronDown size={16} />
              </button>

              {showDropdown && (
                <div className="absolute left-0 mt-2 w-48 bg-white border border-gray-200 rounded shadow-lg z-10">
                  {accounts.map(account => (
                    <button
                      key={account.id}
                      onClick={() => {
                        dispatch(setCurrentAccountId(account.id));
                        setShowDropdown(false);
                      }}
                      className={`block w-full text-left px-4 py-2 hover:bg-gray-50 ${
                        account.id === currentAccountId ? 'bg-blue-50 text-blue-700' : ''
                      }`}
                    >
                      {account.account_name}
                    </button>
                  ))}
                  <button
                    onClick={() => setShowNewAccount(true)}
                    className="block w-full text-left px-4 py-2 text-blue-600 hover:bg-gray-50 border-t"
                  >
                    + New Account
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-gray-700 text-sm">{user?.email}</span>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition text-sm"
            >
              Logout
            </button>
          </div>
        </div>

        {/* New Account Modal */}
        {showNewAccount && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-20">
            <div className="bg-white p-6 rounded shadow-lg max-w-sm w-full mx-4">
              <h2 className="text-lg font-bold mb-4">Create New Account</h2>
              <input
                type="text"
                placeholder="Account name"
                value={newAccountName}
                onChange={(e) => setNewAccountName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => setShowNewAccount(false)}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateAccount}
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading ? 'Creating...' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Update Dashboard to use Header**

Modify `Frontend/src/pages/Dashboard.jsx`:
```javascript
import Header from '../components/Header';

export default function Dashboard() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Dashboard</h2>
        <p className="text-gray-600">Select a feature from navigation to begin.</p>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Test accounts flow**

Visit dashboard, create multiple accounts, verify you can switch between them.

- [ ] **Step 6: Commit**

```bash
cd Frontend
git add src/components/Header.jsx src/api/accounts.js src/redux/slices/authSlice.js src/pages/Dashboard.jsx
git commit -m "feat: account creation and switching"
```

---

### Task 7: Trades - Backend (Manual Entry CRUD)

**Files:**
- Create: `Backend/src/modules/trades/tradeRoutes.js`
- Create: `Backend/src/modules/trades/tradeController.js`
- Create: `Backend/src/modules/trades/tradeService.js`

**Steps:**

- [ ] **Step 1: Create tradeService**

Create `Backend/src/modules/trades/tradeService.js`:
```javascript
const sql = require('mssql');
const { pool } = require('../../database/connection');

class TradeService {
  async createTrade(accountId, tradeData) {
    try {
      const { asset, assetType, entryPrice, exitPrice, positionSize, entryDate, exitDate, notes } = tradeData;

      // Calculate P&L
      const pnl = (exitPrice - entryPrice) * positionSize;

      const result = await pool.request()
        .input('accountId', sql.Int, accountId)
        .input('asset', sql.NVarChar(100), asset)
        .input('assetType', sql.NVarChar(50), assetType)
        .input('entryPrice', sql.Decimal(18, 2), entryPrice)
        .input('exitPrice', sql.Decimal(18, 2), exitPrice)
        .input('positionSize', sql.Decimal(18, 2), positionSize)
        .input('entryDate', sql.DateTime, new Date(entryDate))
        .input('exitDate', sql.DateTime, new Date(exitDate))
        .input('pnl', sql.Decimal(18, 2), pnl)
        .input('notes', sql.NVarChar(sql.MAX), notes || null)
        .query(
          `INSERT INTO Trades (account_id, asset, asset_type, entry_price, exit_price, position_size, entry_date, exit_date, pnl, notes)
           VALUES (@accountId, @asset, @assetType, @entryPrice, @exitPrice, @positionSize, @entryDate, @exitDate, @pnl, @notes);
           SELECT SCOPE_IDENTITY() as id`
        );

      return { 
        id: result.recordset[0].id, 
        ...tradeData, 
        pnl 
      };
    } catch (error) {
      throw error;
    }
  }

  async getTrades(accountId, filters = {}) {
    try {
      let query = 'SELECT id, account_id, asset, asset_type, entry_price, exit_price, position_size, entry_date, exit_date, pnl, notes, created_at FROM Trades WHERE account_id = @accountId';
      const request = pool.request().input('accountId', sql.Int, accountId);

      if (filters.startDate) {
        query += ' AND entry_date >= @startDate';
        request.input('startDate', sql.DateTime, new Date(filters.startDate));
      }

      if (filters.endDate) {
        query += ' AND exit_date <= @endDate';
        request.input('endDate', sql.DateTime, new Date(filters.endDate));
      }

      if (filters.assetType) {
        query += ' AND asset_type = @assetType';
        request.input('assetType', sql.NVarChar(50), filters.assetType);
      }

      query += ' ORDER BY entry_date DESC';

      const result = await request.query(query);
      return result.recordset;
    } catch (error) {
      throw error;
    }
  }

  async updateTrade(tradeId, accountId, tradeData) {
    try {
      const { asset, assetType, entryPrice, exitPrice, positionSize, entryDate, exitDate, notes } = tradeData;
      const pnl = (exitPrice - entryPrice) * positionSize;

      const result = await pool.request()
        .input('tradeId', sql.Int, tradeId)
        .input('accountId', sql.Int, accountId)
        .input('asset', sql.NVarChar(100), asset)
        .input('assetType', sql.NVarChar(50), assetType)
        .input('entryPrice', sql.Decimal(18, 2), entryPrice)
        .input('exitPrice', sql.Decimal(18, 2), exitPrice)
        .input('positionSize', sql.Decimal(18, 2), positionSize)
        .input('entryDate', sql.DateTime, new Date(entryDate))
        .input('exitDate', sql.DateTime, new Date(exitDate))
        .input('pnl', sql.Decimal(18, 2), pnl)
        .input('notes', sql.NVarChar(sql.MAX), notes || null)
        .query(
          `UPDATE Trades SET asset = @asset, asset_type = @assetType, entry_price = @entryPrice, exit_price = @exitPrice,
           position_size = @positionSize, entry_date = @entryDate, exit_date = @exitDate, pnl = @pnl, notes = @notes
           WHERE id = @tradeId AND account_id = @accountId;
           SELECT @@ROWCOUNT as updated`
        );

      if (result.recordset[0].updated === 0) {
        throw new Error('Trade not found or unauthorized');
      }

      return { id: tradeId, ...tradeData, pnl };
    } catch (error) {
      throw error;
    }
  }

  async deleteTrade(tradeId, accountId) {
    try {
      const result = await pool.request()
        .input('tradeId', sql.Int, tradeId)
        .input('accountId', sql.Int, accountId)
        .query('DELETE FROM Trades WHERE id = @tradeId AND account_id = @accountId; SELECT @@ROWCOUNT as deleted');

      if (result.recordset[0].deleted === 0) {
        throw new Error('Trade not found or unauthorized');
      }

      return { message: 'Trade deleted' };
    } catch (error) {
      throw error;
    }
  }
}

module.exports = new TradeService();
```

- [ ] **Step 2: Create tradeController**

Create `Backend/src/modules/trades/tradeController.js`:
```javascript
const tradeService = require('./tradeService');

class TradeController {
  async createTrade(req, res, next) {
    try {
      const { accountId } = req.params;
      const tradeData = req.body;

      if (!accountId || !tradeData.asset || !tradeData.entryPrice || !tradeData.exitPrice) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      const trade = await tradeService.createTrade(parseInt(accountId), tradeData);
      res.status(201).json(trade);
    } catch (error) {
      next(error);
    }
  }

  async getTrades(req, res, next) {
    try {
      const { accountId } = req.params;
      const filters = req.query;

      const trades = await tradeService.getTrades(parseInt(accountId), filters);
      res.status(200).json(trades);
    } catch (error) {
      next(error);
    }
  }

  async updateTrade(req, res, next) {
    try {
      const { accountId, tradeId } = req.params;
      const tradeData = req.body;

      const trade = await tradeService.updateTrade(parseInt(tradeId), parseInt(accountId), tradeData);
      res.status(200).json(trade);
    } catch (error) {
      next(error);
    }
  }

  async deleteTrade(req, res, next) {
    try {
      const { accountId, tradeId } = req.params;

      const result = await tradeService.deleteTrade(parseInt(tradeId), parseInt(accountId));
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new TradeController();
```

- [ ] **Step 3: Create tradeRoutes**

Create `Backend/src/modules/trades/tradeRoutes.js`:
```javascript
const express = require('express');
const tradeController = require('./tradeController');
const authMiddleware = require('../../middleware/authMiddleware');

const router = express.Router();

router.post('/:accountId', authMiddleware.authenticate, (req, res, next) => tradeController.createTrade(req, res, next));
router.get('/:accountId', authMiddleware.authenticate, (req, res, next) => tradeController.getTrades(req, res, next));
router.put('/:accountId/:tradeId', authMiddleware.authenticate, (req, res, next) => tradeController.updateTrade(req, res, next));
router.delete('/:accountId/:tradeId', authMiddleware.authenticate, (req, res, next) => tradeController.deleteTrade(req, res, next));

module.exports = router;
```

- [ ] **Step 4: Register routes in Server.js**

Modify `Backend/src/Server.js`:
```javascript
const tradeRoutes = require('./modules/trades/tradeRoutes');

// Add to routes section:
app.use('/api/trades', tradeRoutes);
```

- [ ] **Step 5: Test trade endpoints**

```bash
# Create trade
curl -X POST http://localhost:5000/api/trades/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "asset":"AAPL",
    "assetType":"stock",
    "entryPrice":150.00,
    "exitPrice":155.00,
    "positionSize":10,
    "entryDate":"2026-05-20",
    "exitDate":"2026-05-21",
    "notes":"Test trade"
  }'

# Get trades
curl -X GET http://localhost:5000/api/trades/1 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

- [ ] **Step 6: Commit**

```bash
cd Backend
git add src/modules/trades/
git commit -m "feat: trade CRUD operations"
```

---

### Task 8: Trades - Frontend (Manual Entry Form & Table)

**Files:**
- Create: `Frontend/src/pages/TradeEntry.jsx`
- Create: `Frontend/src/components/TradeTable.jsx`
- Create: `Frontend/src/api/trades.js`
- Create: `Frontend/src/hooks/useTrades.js`
- Modify: `Frontend/src/redux/slices/tradesSlice.js`

**Steps:**

- [ ] **Step 1: Create trades API**

Create `Frontend/src/api/trades.js`:
```javascript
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
```

- [ ] **Step 2: Create useTrades hook**

Create `Frontend/src/hooks/useTrades.js`:
```javascript
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchTradesStart,
  fetchTradesSuccess,
  fetchTradesFailure,
  addTrade,
  deleteTrade
} from '../redux/slices/tradesSlice';
import { tradesAPI } from '../api/trades';

export const useTrades = () => {
  const dispatch = useDispatch();
  const { trades, loading, error } = useSelector(state => state.trades);
  const { currentAccountId } = useSelector(state => state.auth);

  const getTrades = async (filters = {}) => {
    dispatch(fetchTradesStart());
    try {
      const data = await tradesAPI.getTrades(currentAccountId, filters);
      dispatch(fetchTradesSuccess(data));
      return data;
    } catch (err) {
      dispatch(fetchTradesFailure(err.response?.data?.error || 'Failed to load trades'));
      return [];
    }
  };

  const createTrade = async (tradeData) => {
    try {
      const trade = await tradesAPI.createTrade(currentAccountId, tradeData);
      dispatch(addTrade(trade));
      return true;
    } catch (err) {
      console.error('Failed to create trade:', err);
      return false;
    }
  };

  const removeTrade = async (tradeId) => {
    try {
      await tradesAPI.deleteTrade(currentAccountId, tradeId);
      dispatch(deleteTrade(tradeId));
      return true;
    } catch (err) {
      console.error('Failed to delete trade:', err);
      return false;
    }
  };

  return {
    trades,
    loading,
    error,
    getTrades,
    createTrade,
    removeTrade
  };
};
```

- [ ] **Step 3: Create TradeEntry page**

Create `Frontend/src/pages/TradeEntry.jsx`:
```javascript
import { useState } from 'react';
import { useTrades } from '../hooks/useTrades';
import Header from '../components/Header';
import TradeTable from '../components/TradeTable';

export default function TradeEntry() {
  const { createTrade, removeTrade, trades, loading } = useTrades();
  const [formData, setFormData] = useState({
    asset: '',
    assetType: 'stock',
    entryPrice: '',
    exitPrice: '',
    positionSize: '',
    entryDate: '',
    exitDate: '',
    notes: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.asset || !formData.entryPrice || !formData.exitPrice) {
      alert('Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);
    const success = await createTrade({
      ...formData,
      entryPrice: parseFloat(formData.entryPrice),
      exitPrice: parseFloat(formData.exitPrice),
      positionSize: parseFloat(formData.positionSize) || 1
    });

    if (success) {
      setFormData({
        asset: '',
        assetType: 'stock',
        entryPrice: '',
        exitPrice: '',
        positionSize: '',
        entryDate: '',
        exitDate: '',
        notes: ''
      });
      alert('Trade created successfully!');
    } else {
      alert('Failed to create trade');
    }
    setIsSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h2 className="text-2xl font-bold mb-6">Record Trade</h2>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Form */}
          <div className="lg:col-span-1">
            <div className="bg-white p-6 rounded shadow">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Asset *</label>
                  <input
                    type="text"
                    name="asset"
                    value={formData.asset}
                    onChange={handleChange}
                    placeholder="AAPL"
                    className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Asset Type</label>
                  <select
                    name="assetType"
                    value={formData.assetType}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="stock">Stock</option>
                    <option value="forex">Forex</option>
                    <option value="futures">Futures</option>
                    <option value="options">Options</option>
                    <option value="crypto">Crypto</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Entry Price *</label>
                  <input
                    type="number"
                    name="entryPrice"
                    value={formData.entryPrice}
                    onChange={handleChange}
                    step="0.01"
                    className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Exit Price *</label>
                  <input
                    type="number"
                    name="exitPrice"
                    value={formData.exitPrice}
                    onChange={handleChange}
                    step="0.01"
                    className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Position Size</label>
                  <input
                    type="number"
                    name="positionSize"
                    value={formData.positionSize}
                    onChange={handleChange}
                    step="0.01"
                    className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Entry Date</label>
                  <input
                    type="date"
                    name="entryDate"
                    value={formData.entryDate}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Exit Date</label>
                  <input
                    type="date"
                    name="exitDate"
                    value={formData.exitDate}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                  <textarea
                    name="notes"
                    value={formData.notes}
                    onChange={handleChange}
                    rows="3"
                    className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  ></textarea>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 font-medium"
                >
                  {isSubmitting ? 'Submitting...' : 'Record Trade'}
                </button>
              </form>
            </div>
          </div>

          {/* Trade Table */}
          <div className="lg:col-span-2">
            <TradeTable trades={trades} onDelete={removeTrade} loading={loading} />
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Create TradeTable component**

Create `Frontend/src/components/TradeTable.jsx`:
```javascript
import { Trash2 } from 'lucide-react';

export default function TradeTable({ trades, onDelete, loading }) {
  if (loading) {
    return <div className="text-center py-8 text-gray-500">Loading trades...</div>;
  }

  if (trades.length === 0) {
    return <div className="text-center py-8 text-gray-500">No trades recorded yet</div>;
  }

  return (
    <div className="bg-white rounded shadow overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase">Asset</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase">Entry</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase">Exit</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase">Size</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase">P&L</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase">Date</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {trades.map(trade => (
              <tr key={trade.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-sm font-medium text-gray-900">{trade.asset}</td>
                <td className="px-4 py-3 text-sm text-gray-600">${trade.entryPrice.toFixed(2)}</td>
                <td className="px-4 py-3 text-sm text-gray-600">${trade.exitPrice.toFixed(2)}</td>
                <td className="px-4 py-3 text-sm text-gray-600">{trade.positionSize}</td>
                <td className={`px-4 py-3 text-sm font-medium ${trade.pnl >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  ${trade.pnl.toFixed(2)}
                </td>
                <td className="px-4 py-3 text-sm text-gray-600">
                  {new Date(trade.entryDate).toLocaleDateString()}
                </td>
                <td className="px-4 py-3 text-sm">
                  <button
                    onClick={() => onDelete(trade.id)}
                    className="text-red-600 hover:text-red-800"
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Test trade creation**

Visit `/trades` (will add routing next), create a trade, verify it appears in the table.

- [ ] **Step 6: Commit**

```bash
cd Frontend
git add src/pages/TradeEntry.jsx src/components/TradeTable.jsx src/api/trades.js src/hooks/useTrades.js
git commit -m "feat: manual trade entry form and table"
```

---

This completes **Phase 1** with all core authentication, account, and trade entry features. The remaining phases (imports, analytics, goals) follow the same pattern.

**To continue:** Run Phase 2 (CSV/Screenshot Imports), Phase 3 (Analytics), Phase 4 (Goals), Phase 5 (Polish) using the same modular approach, developing frontend and backend in parallel for each feature.

Would you like me to continue with the remaining phases (imports, analytics, goals), or would you prefer to start executing these tasks?
