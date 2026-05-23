# TradeQut Trading Journal Application - Design Specification

**Date:** 2026-05-23  
**Status:** Design Approved  
**Project:** Tanalysis (TradeQut Clone)

---

## Executive Summary

Build a free online trading journal application that enables traders to document, analyze, and refine their trading outcomes. The application supports manual trade entry, CSV imports, screenshot/image imports with AI extraction, multi-asset support (stocks, forex, futures, options, crypto), analytics dashboards, goal setting with rule enforcement, and account isolation.

**Tech Stack:**
- **Backend:** Node.js + Express, SQL Server, Google Generative AI
- **Frontend:** React 19 + Vite, Redux Toolkit, Recharts, Tailwind CSS
- **Architecture:** Modular Monolith

---

## 1. Architecture Overview

### Backend Structure (Modular Monolith)

```
src/
├── modules/
│   ├── auth/          (JWT, OAuth, user management, password hashing)
│   ├── trades/        (CRUD operations, trade validation, calculations)
│   ├── imports/       (CSV parser, AI image extraction via Gemini API)
│   ├── analytics/     (metrics calculation, chart data generation)
│   ├── goals/         (goal CRUD, rule enforcement, alert logic)
│   └── accounts/      (account isolation, account switching)
├── middleware/        (auth guards, error handling, validation, CORS)
├── database/          (SQL Server connection, migrations, schemas)
├── services/          (shared business logic, utility functions)
└── Server.js          (Express setup, route registration, startup)
```

Each module is self-contained with its own routes, controllers, and database queries. Modules communicate through services to avoid tight coupling.

### Frontend Structure (React + Redux)

```
src/
├── pages/
│   ├── Dashboard.jsx      (main analytics view)
│   ├── TradeEntry.jsx     (manual trade form)
│   ├── Imports.jsx        (CSV/screenshot upload)
│   ├── Analytics.jsx      (detailed charts and metrics)
│   ├── Goals.jsx          (goal setting and rules)
│   └── Journal.jsx        (trade journal with notes)
├── components/
│   ├── TradeTable.jsx     (sortable trades list)
│   ├── Charts.jsx         (Recharts components)
│   ├── ImportModal.jsx    (file upload and preview)
│   ├── GoalWidget.jsx     (progress tracking)
│   └── Header.jsx         (nav, account switcher)
├── redux/
│   ├── slices/
│   │   ├── authSlice.js   (user, auth state)
│   │   ├── tradesSlice.js (trades, filters)
│   │   ├── analyticsSlice.js (metrics, charts)
│   │   └── uiSlice.js     (modals, notifications)
│   └── store.js
├── api/
│   ├── auth.js            (login, signup, OAuth)
│   ├── trades.js          (CRUD endpoints)
│   ├── imports.js         (CSV, screenshot upload)
│   ├── analytics.js       (metrics endpoints)
│   └── axiosInstance.js   (interceptors, auth headers)
├── hooks/
│   ├── useAuth.js         (login, logout, token management)
│   ├── useTrades.js       (trade queries, mutations)
│   └── useAnalytics.js    (metrics queries)
└── App.jsx
```

---

## 2. Database Schema (SQL Server)

### Users Table
```sql
CREATE TABLE Users (
    id INT PRIMARY KEY IDENTITY(1,1),
    email NVARCHAR(255) UNIQUE NOT NULL,
    password_hash NVARCHAR(255),
    oauth_provider NVARCHAR(50),
    oauth_id NVARCHAR(255),
    created_at DATETIME DEFAULT GETDATE()
);
```

### Accounts Table
```sql
CREATE TABLE Accounts (
    id INT PRIMARY KEY IDENTITY(1,1),
    user_id INT NOT NULL,
    account_name NVARCHAR(255) NOT NULL,
    account_type NVARCHAR(50), -- funded, prop, demo
    created_at DATETIME DEFAULT GETDATE(),
    FOREIGN KEY (user_id) REFERENCES Users(id)
);
```

### Trades Table
```sql
CREATE TABLE Trades (
    id INT PRIMARY KEY IDENTITY(1,1),
    account_id INT NOT NULL,
    asset NVARCHAR(100) NOT NULL,
    asset_type NVARCHAR(50), -- stock, forex, futures, options, crypto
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
```

### Goals Table
```sql
CREATE TABLE Goals (
    id INT PRIMARY KEY IDENTITY(1,1),
    account_id INT NOT NULL,
    goal_type NVARCHAR(50), -- daily_pnl, win_rate, profit_factor
    target_value DECIMAL(18,2) NOT NULL,
    period NVARCHAR(50), -- daily, weekly, monthly
    created_at DATETIME DEFAULT GETDATE(),
    FOREIGN KEY (account_id) REFERENCES Accounts(id)
);
```

### Rules Table
```sql
CREATE TABLE Rules (
    id INT PRIMARY KEY IDENTITY(1,1),
    account_id INT NOT NULL,
    rule_type NVARCHAR(50), -- max_drawdown, max_consecutive_losses
    threshold DECIMAL(18,2) NOT NULL,
    action NVARCHAR(50), -- alert, block
    created_at DATETIME DEFAULT GETDATE(),
    FOREIGN KEY (account_id) REFERENCES Accounts(id)
);
```

---

## 3. Core Features & Components

### 3.1 Authentication Module
- **Email/Password signup and login** with bcrypt password hashing
- **OAuth integration** (Google and GitHub) via third-party libraries
- **JWT token management** (access token in header, refresh token in httpOnly cookie)
- **User session management** with Redux

**API Endpoints:**
- `POST /auth/signup` - Register new user
- `POST /auth/login` - Login with credentials
- `POST /auth/oauth` - OAuth callback handler
- `POST /auth/logout` - Clear tokens
- `POST /auth/refresh` - Refresh JWT token

### 3.2 Trade Entry Module
- **Manual form** with required fields: asset, entry_price, exit_price, entry_date, exit_date, position_size, notes
- **Validation:** required fields, numeric validation, exit_date >= entry_date
- **Automatic P&L calculation:** `(exit_price - entry_price) * position_size`
- **Trade storage** in SQL Server with account_id isolation

**API Endpoints:**
- `POST /trades` - Create trade
- `GET /trades?account_id=X` - List trades for account
- `PUT /trades/:id` - Update trade
- `DELETE /trades/:id` - Delete trade

### 3.3 Import Module

#### CSV Import
- **Format:** asset, entry_price, exit_price, entry_date, exit_date, position_size, notes
- **Parsing:** Use node CSV library, handle malformed rows
- **Validation:** Same rules as manual entry
- **Bulk insert:** Insert all valid trades in single transaction
- **Error reporting:** Return list of failed rows with reasons

#### Screenshot/Image Import
- **Upload:** Accept PNG, JPG, WebP files (max 5MB)
- **AI Extraction:** Send image to Google Generative AI (Gemini)
- **Extraction fields:** entry_price, exit_price, P&L, trade_date (basic fields only)
- **User confirmation:** Show extracted data for manual review before insertion
- **Fallback:** If extraction fails, show extracted text for manual correction

**API Endpoints:**
- `POST /imports/csv` - Upload and parse CSV
- `POST /imports/screenshot` - Upload image, extract via Gemini
- `GET /imports/preview` - Get preview of import before confirmation

### 3.4 Analytics Module

**Metrics Calculated:**
- **Win Rate:** (winning_trades / total_trades) * 100
- **P&L:** Sum of all trade P&L values
- **Profit Factor:** (sum of winning trades) / (sum of losing trades)
- **Drawdown:** Peak-to-trough decline in cumulative P&L
- **Risk-Reward Ratio:** Average win size / average loss size

**Views:**
- **Dashboard:** Key metrics cards, recent trades, equity curve chart
- **Calendar:** Daily P&L aggregated per day, weekly/monthly totals
- **Charts:** 
  - Equity curve (line chart)
  - Win/loss distribution (pie chart)
  - Monthly P&L (bar chart)
  - Asset performance (bar chart)
- **Filtering:** Date range, asset type, win/loss only

**API Endpoints:**
- `GET /analytics/metrics?account_id=X` - Get calculated metrics
- `GET /analytics/calendar?account_id=X&month=YYYY-MM` - Get daily P&L
- `GET /analytics/charts?account_id=X&type=equity` - Get chart data

### 3.5 Goals & Rules Module

**Goals:**
- User defines goals: daily P&L target, win rate target, profit factor target
- Goals are per-account and per-period (daily, weekly, monthly)
- Display progress: actual vs target

**Rules:**
- User defines rules: max drawdown %, max consecutive losses
- Rules are **enforced before trade insertion**
- If rule violated: return error/alert to frontend
- Actions: alert (warn user) or block (prevent trade insertion)

**API Endpoints:**
- `POST /goals` - Create goal
- `GET /goals?account_id=X` - List goals
- `DELETE /goals/:id` - Delete goal
- `POST /rules` - Create rule
- `GET /rules?account_id=X` - List rules
- `DELETE /rules/:id` - Delete rule
- `POST /rules/check` - Check if trade violates rules (called before trade insertion)

### 3.6 Account Management
- **Account Isolation:** All queries filtered by account_id
- **Account Switching:** User can select active account, stored in JWT + Redux
- **Independent Stats:** Each account has separate trades, metrics, goals, rules

**API Endpoints:**
- `POST /accounts` - Create new account
- `GET /accounts?user_id=X` - List user's accounts
- `PUT /accounts/:id` - Rename account
- `DELETE /accounts/:id` - Delete account

---

## 4. Data Flow

### Trade Entry Flow
```
User (Manual Entry Form) 
  → Validate form (frontend) 
  → POST /trades (with account_id) 
  → Backend: Check rules 
  → Calculate P&L 
  → Insert to SQL Server 
  → Return trade object 
  → Update Redux 
  → Update Dashboard (recalculate metrics)
```

### CSV Import Flow
```
User (Select CSV file) 
  → POST /imports/csv 
  → Backend: Parse CSV, validate rows 
  → Show preview (failed rows highlighted) 
  → User confirms 
  → POST /imports/csv/confirm 
  → Bulk insert valid trades 
  → Recalculate analytics
```

### Screenshot Import Flow
```
User (Upload screenshot) 
  → POST /imports/screenshot 
  → Backend: Send to Gemini API 
  → Extract (entry_price, exit_price, P&L, date) 
  → Return extracted data + original image 
  → User reviews and confirms 
  → Create trade from extracted data 
  → Recalculate analytics
```

### Analytics Calculation Flow
```
Frontend requests GET /analytics/metrics?account_id=X
  → Backend: Query all trades for account_id
  → Calculate: win rate, P&L, profit factor, drawdown
  → Generate chart data (equity curve, distributions)
  → Cache result (Redis if needed for performance)
  → Return to frontend
  → Redux stores metrics
  → Charts render with data
```

---

## 5. Error Handling

### Frontend Validation
- Required fields check
- Numeric validation (prices must be > 0)
- Date validation (exit_date >= entry_date, not in future)
- File upload validation (size, format)
- Show field-specific error messages

### Backend Validation
- User input sanitization (prevent SQL injection via parameterized queries)
- Business logic validation (P&L calculation, rule enforcement)
- File parsing errors (CSV malformed rows, image processing failures)
- Database constraint violations (foreign key, unique)

### Error Responses
- `400 Bad Request` - Validation errors (return field-level details)
- `401 Unauthorized` - Missing/invalid auth token
- `403 Forbidden` - Accessing other user's data
- `404 Not Found` - Resource not found
- `500 Internal Server Error` - Server errors (log, return generic message)

### AI Extraction Fallback
- If Gemini extraction fails or returns low confidence: show user the raw extracted text and allow manual correction
- Allow user to manually edit all extracted fields before confirmation

---

## 6. Testing Strategy

### Backend Unit Tests
- P&L calculation logic (various price scenarios)
- Win rate calculation (edge cases: no wins, no losses)
- Profit factor calculation
- CSV parsing (valid rows, malformed, mixed)
- Rule enforcement logic (drawdown, consecutive losses)
- Password hashing and JWT validation

### Backend Integration Tests
- Auth flow: signup → login → token refresh → logout
- Trade CRUD: create, read, update, delete with account isolation
- Import workflows: CSV parsing end-to-end, screenshot upload + extraction
- Analytics: calculate metrics on sample data, verify accuracy
- Rule enforcement: trade blocked when rule violated

### Frontend Tests (Jest + React Testing Library)
- Trade entry form validation (required fields, numeric checks)
- Redux state updates (auth, trades, analytics slices)
- API error handling (show error messages)
- Chart rendering with sample data
- Account switching (Redux state updated)

### Manual Testing
- End-to-end: signup → create account → enter trades → set goal/rule → view dashboard
- CSV import: upload valid CSV, verify trades created, check error handling on malformed CSV
- Screenshot import: upload broker screenshot, verify Gemini extraction, confirm and create trade
- Analytics: enter multiple trades, verify metrics calculated correctly
- Rule enforcement: set rule (max drawdown), enter trade that violates, verify blocked
- Account switching: create 2 accounts, enter trades in each, verify isolation

---

## 7. Implementation Phases

### Phase 1: Core Trading Journal (Weeks 1-2)
**Deliverables:**
- User authentication (email/password + OAuth)
- Account creation
- Manual trade entry form with validation
- Trade list/table view with sorting and filtering
- Free-text notes per trade
- Database setup (Users, Accounts, Trades tables)
- Basic error handling and middleware

**Success Criteria:** User can signup, create account, enter trades, view trade list

### Phase 2: Import Features (Week 3)
**Deliverables:**
- CSV import (parse, validate, preview, bulk insert)
- Screenshot upload to Gemini API (extract basic fields)
- Import error handling and reporting
- CSV parser tests

**Success Criteria:** User can import trades via CSV and screenshot with error reporting

### Phase 3: Analytics Dashboard (Weeks 4-5)
**Deliverables:**
- Core metrics calculation (win rate, P&L, profit factor, drawdown)
- Calendar view with daily P&L and monthly totals
- Charts: equity curve, win/loss distribution, monthly performance
- Filters: date range, asset type
- Analytics page with all views

**Success Criteria:** Dashboard displays accurate metrics and charts update when trades added

### Phase 4: Goals & Rules (Week 6)
**Deliverables:**
- Goal setting UI (daily P&L, win rate, profit factor targets)
- Rule definition UI (max drawdown, max consecutive losses)
- Rule enforcement logic (check before trade insertion)
- Alert/block notifications
- Progress tracking widgets

**Success Criteria:** Goals display progress, rules block/alert on violations

### Phase 5: Polish & Multi-Account (Week 7)
**Deliverables:**
- Account switching UI
- CSV export functionality
- Bug fixes and optimizations
- UI/UX refinements to match TradeQut design
- Performance testing

**Success Criteria:** App is stable, responsive, and feature-complete per spec

---

## 8. Security Considerations

- **Passwords:** Hashed with bcrypt (rounds: 10+)
- **JWT:** Signed with strong secret, short expiry (1 hour), refresh token for longer sessions
- **OAuth:** Use secure libraries (e.g., passport.js)
- **SQL Injection:** Parameterized queries (mssql library handles this)
- **Account Isolation:** All queries filtered by account_id + user_id verification
- **CORS:** Restrict to frontend domain
- **File Uploads:** Validate size (max 5MB), MIME type, scan for malware (optional)
- **Sensitive Data:** Never log passwords, API keys, or PII

---

## 9. Performance Considerations

- **Database Indexing:** Index on (account_id, entry_date) for fast trade queries
- **Redis Caching:** Cache analytics metrics (5-min TTL) to reduce calculation overhead
- **Frontend State:** Redux keeps trades and metrics in memory to avoid refetching
- **Pagination:** Show 50 trades per page, load more on scroll
- **Lazy Loading:** Load charts only when tab is opened
- **API Optimization:** Return only required fields, use query parameters for filtering

---

## 10. Deployment & Infrastructure

- **Backend:** Node.js server on VM or container (Docker)
- **Database:** SQL Server (Azure SQL or on-premise)
- **Frontend:** Build with Vite, deploy to static hosting (Vercel, AWS S3 + CloudFront, etc.)
- **AI API:** Google Generative AI (Gemini) - requires API key in backend env vars
- **Environment Variables:** .env file for DB connection, JWT secret, OAuth credentials, Gemini API key

---

## 11. Dependencies & Versions

**Backend:**
- express: ^5.2.1
- mongoose: ^9.1.5 (ORM for SQL via node-orm or direct mssql)
- mssql: ^12.2.0
- bcrypt: ^6.0.0
- jsonwebtoken: ^9.0.3
- @google/generative-ai: ^0.24.1
- dotenv: ^17.2.3
- cors: ^2.8.6
- nodemailer: ^8.0.1 (for email verification)
- csv-parser: ^3.0.0

**Frontend:**
- react: ^19.2.0
- react-router-dom: ^7.13.0
- @reduxjs/toolkit: ^2.11.2
- react-redux: ^9.2.0
- recharts: ^3.7.0
- axios: ^1.13.4
- tailwindcss: ^4.1.18
- lucide-react: ^0.563.0
- vite: ^7.2.4

---

## 12. Out of Scope (Future Phases)

- Advanced tax reporting
- Broker API integrations (auto-sync trades)
- Mobile app
- Real-time notifications
- Social features (share trades, compete with other traders)
- Advanced pattern recognition
- Subscription billing

---

## Design Approval

- **Architecture:** Modular Monolith (Express + React)
- **Database:** SQL Server
- **Authentication:** Email/Password + OAuth
- **Imports:** Manual, CSV, Screenshot
- **Analytics:** Core metrics + Calendar + Charts
- **Goals & Rules:** Both with enforcement
- **Account Isolation:** Per-account data separation
- **Phasing:** Core Journal → Imports → Analytics → Goals → Polish
- **Testing:** Unit + Integration + Manual
