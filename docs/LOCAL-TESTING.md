# Local Testing Guide

## Prerequisites

- Node.js 18+
- SQL Server (local instance or connection string)
- npm packages installed in both Backend and Frontend directories

## Backend Testing

### Setup

```bash
cd Backend

# Install dependencies
npm install

# Create .env file (copy from .env.example)
cp .env.example .env

# Update .env with your local SQL Server connection
```

### Running Tests

```bash
# Run all backend tests
npm test

# Run specific test file
npm test -- __tests__/auth.test.js

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage
```

### Expected Output

```
PASS  __tests__/auth.test.js
PASS  __tests__/accounts.test.js
PASS  __tests__/trades.test.js

Test Suites: 3 passed, 3 total
Tests:       18 passed, 18 total
```

## Frontend Testing

### Setup

```bash
cd Frontend

# Install dependencies
npm install

# Create .env file
echo 'VITE_API_URL=http://localhost:5000/api' > .env
```

### Running Tests

```bash
# Run all frontend tests
npm test

# Run tests in UI mode (interactive)
npm run test:ui

# Run specific test file
npm test -- __tests__/pages/LoginPage.test.jsx

# Generate coverage
npm run test:coverage
```

### Expected Output

```
✓ __tests__/pages/LoginPage.test.jsx (4)
✓ __tests__/hooks/useAuth.test.js (5)

Test Files  2 passed (2)
Tests  9 passed (9)
```

## Linting

### Backend

```bash
cd Backend
npm run lint

# Fix linting errors automatically
npm run lint -- --fix
```

### Frontend

```bash
cd Frontend
npm run lint

# Fix linting errors automatically
npm run lint -- --fix
```

## Full Build Test

```bash
# Backend build
cd Backend
npm run build  # If build script exists, otherwise npm install validates

# Frontend build
cd Frontend
npm run build

# Check build output size
ls -lh dist/
```

## Database Migrations

```bash
# Run migrations locally
cd Backend
node scripts/run-migrations.js

# Expected output:
# 🔧 Starting database migrations...
# 🔄 Applying migration: 001-initial-schema...
# ✅ Applied: 001-initial-schema
# ✨ All migrations completed successfully!
```

## Health Check

```bash
# Start the backend server
cd Backend
npm run dev

# In another terminal, run health check
cd Backend
API_URL=http://localhost:5000 node scripts/health-check.js

# Expected output:
# ✅ Health check PASSED
```

## Pre-Commit Checklist

Before pushing to GitHub:

- [ ] All tests pass locally: `npm test`
- [ ] Linting passes: `npm run lint`
- [ ] Build succeeds: `npm run build`
- [ ] No console errors or warnings
- [ ] Database migrations execute successfully
- [ ] Health check passes
- [ ] Your feature works as expected manually

## Troubleshooting

### Tests fail with "Cannot find module"

```bash
# Clear node_modules and reinstall
rm -rf node_modules
npm install
```

### Database connection errors

```bash
# Verify SQL Server is running
sqlcmd -S localhost -Q "SELECT @@VERSION;"

# Check .env file has correct connection string
cat .env | grep SQL_
```

### Port 5000 already in use

```bash
# Find process using port 5000
lsof -i :5000

# Kill the process
kill -9 <PID>

# Or use different port
PORT=5001 npm run dev
```

## Performance Testing

```bash
# Test backend with Apache Bench
ab -n 100 -c 10 http://localhost:5000/api/health

# Monitor memory usage
npm run test:coverage  # Generates coverage report with memory stats
```
