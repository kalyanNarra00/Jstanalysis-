# TradeQut CI/CD Pipeline Design

**Date:** 2026-05-23  
**Status:** Design Approved  
**Project:** TradeQut (Trading Journal Application)

---

## Executive Summary

Implement a GitHub Actions-based CI/CD pipeline with three AWS environments (Dev, Staging, Production). The pipeline includes:
- Automated testing on pull requests (blocks merge if tests fail)
- Automatic deployment to Dev after merge to main
- Manual approval gates for Staging and Production deployments
- Separate SQL Server instances for each environment
- Database migration automation
- EC2-based application hosting

**Tech Stack:**
- CI/CD: GitHub Actions (free, integrated with repo)
- Infrastructure: AWS EC2 (application), AWS RDS or standalone SQL Server (databases)
- Process Manager: PM2 (keeps app running, auto-restart)
- Secrets: GitHub Secrets (encrypted, per-environment)

---

## 1. Pipeline Architecture

### Overall Flow

```
Feature Branch Development
        ↓
    GitHub PR
        ↓
[GitHub Actions: Test Suite]
    - Lint backend
    - Lint frontend
    - Build backend
    - Build frontend
    - Unit tests backend
    - Unit tests frontend
    ❌ BLOCKS MERGE if any fail
        ↓
    Code Review + Approval
        ↓
    Merge to main
        ↓
[GitHub Actions: Auto Deploy to Dev]
    - Build & deploy backend
    - Build & deploy frontend
    - Run database migrations
    - Health check
        ↓
[Manual Trigger: Deploy to Staging]
    - Requires manual approval in GitHub
    - Same process as Dev
        ↓
[Manual Trigger: Deploy to Production]
    - Requires manual approval + confirmation comment
    - Same process as Staging
```

### Key Principles

1. **Main branch is always deployable** — Tests block merge if they fail
2. **Dev auto-deploys** — Fastest feedback for developers
3. **Staging/Prod require approval** — Prevents accidental production pushes
4. **Each environment is isolated** — Different servers, databases, credentials
5. **Migrations are automated** — Schema changes included in deployments

---

## 2. GitHub Actions Workflows

### 2.1 Workflow: Pull Request Tests

**Trigger:** Every push to any PR

**Jobs:**

1. **Lint Backend**
   - Run: `cd Backend && npm run lint`
   - Catches code style issues early
   - ❌ Fails PR if linting errors found

2. **Lint Frontend**
   - Run: `cd Frontend && npm run lint`
   - Catches code style issues early
   - ❌ Fails PR if linting errors found

3. **Build Backend**
   - Run: `cd Backend && npm install && npm run build` (if build script exists)
   - Validates no syntax errors
   - ❌ Fails PR if build fails

4. **Build Frontend**
   - Run: `cd Frontend && npm install && npm run build`
   - Validates Vite build succeeds
   - ❌ Fails PR if build fails

5. **Unit Tests Backend**
   - Run: `cd Backend && npm test`
   - Executes all backend unit tests
   - ❌ Fails PR if any test fails

6. **Unit Tests Frontend**
   - Run: `cd Frontend && npm test`
   - Executes all frontend unit tests
   - ❌ Fails PR if any test fails

**Merge Protection:** GitHub branch protection rule requires all checks to pass before merge

---

### 2.2 Workflow: Deploy to Dev (Auto)

**Trigger:** Merge to main branch (automatic)

**Jobs:**

1. **Build Backend**
   - Run: `cd Backend && npm install && npm run build`

2. **Build Frontend**
   - Run: `cd Frontend && npm install && npm run build`

3. **Deploy to Dev EC2**
   - SSH into Dev EC2 instance using GitHub Secret `AWS_DEV_SSH_KEY`
   - Stop current app: `pm2 stop tradequt-backend && pm2 stop tradequt-frontend`
   - Copy new code: `scp -r Backend/* ec2-user@dev-app:/app/backend/`
   - Copy new code: `scp -r Frontend/dist/* ec2-user@dev-app:/app/frontend/dist/`

4. **Run Database Migrations (Dev)**
   - Connect to Dev SQL Server using `DEV_DB_CONNECTION` secret
   - Execute all migration scripts in `Backend/migrations/` in order
   - Validate schema after each migration
   - ❌ Rollback if any migration fails

5. **Start Services**
   - SSH into Dev EC2: `pm2 start Backend/src/Server.js --name tradequt-backend`
   - Verify backend is running: `pm2 log tradequt-backend`
   - Verify frontend is serving (check port 80/443)

6. **Health Check**
   - Poll Dev API: `GET http://dev-app.tradequt.com/api/health`
   - Wait up to 60 seconds for response
   - ❌ Fail deployment if health check doesn't respond

**On Failure:** Rollback to previous version, send notification to Slack/email

---

### 2.3 Workflow: Deploy to Staging (Manual)

**Trigger:** Manual workflow dispatch from GitHub (requires approval)

**Process:** Same as Dev deployment, but targets:
- EC2: `tradequt-staging-app`
- Database: `TanalysisDB_Staging` on Staging SQL Server
- URL: `staging-app.tradequt.com`

**Approval:** Must be manually triggered in GitHub Actions UI

---

### 2.4 Workflow: Deploy to Production (Manual)

**Trigger:** Manual workflow dispatch from GitHub (requires approval + confirmation)

**Process:** Same as Staging deployment, but targets:
- EC2: `tradequt-prod-app`
- Database: `TanalysisDB_Prod` on Production SQL Server
- URL: `api.tradequt.com`

**Extra Safety Gate:** Requires comment with exact text "DEPLOY_PROD" to confirm deployment

**Backup Before Deploy:**
- Before running migrations, backup current database to S3
- Store backup with timestamp: `tradequt-prod-db-2026-05-23-14-30-45.bak`

---

## 3. AWS Infrastructure Setup

### 3.1 EC2 Instances (3 total)

| Environment | Instance Type | Specs | Cost | Purpose |
|---|---|---|---|---|
| **Dev** | t3.micro | 1 vCPU, 1GB RAM, 8GB storage | ~$10/month | Fast iteration, testing |
| **Staging** | t3.small | 1 vCPU, 2GB RAM, 20GB storage | ~$20/month | Pre-production validation |
| **Prod** | t3.medium | 1 vCPU, 4GB RAM, 30GB storage | ~$40/month | Live application |

**Each EC2 Instance Setup:**
- OS: Amazon Linux 2 or Ubuntu 20.04
- Installed: Node.js 18+, PM2 (process manager), nginx (reverse proxy for frontend)
- Directories:
  - `/app/backend/` — Backend Node.js code
  - `/app/frontend/` — Frontend Vite build output (static files)
  - `/var/log/tradequt/` — Application logs
- Services:
  - Backend runs on `localhost:5000` (via PM2)
  - Frontend served on port `80/443` via nginx
  - PM2 configured to auto-restart on crash

---

### 3.2 SQL Server Instances (3 total)

| Environment | Instance | Database | Connection String |
|---|---|---|---|
| **Dev** | `tradequt-dev-sqlserver` | `TanalysisDB_Dev` | `Server=dev-sqlserver.tradequt.com;Database=TanalysisDB_Dev;Trusted_Connection=yes;` |
| **Staging** | `tradequt-staging-sqlserver` | `TanalysisDB_Staging` | `Server=staging-sqlserver.tradequt.com;Database=TanalysisDB_Staging;Trusted_Connection=yes;` |
| **Prod** | `tradequt-prod-sqlserver` | `TanalysisDB_Prod` | `Server=prod-sqlserver.tradequt.com;Database=TanalysisDB_Prod;Trusted_Connection=yes;` |

**Setup:**
- Each server has its own instance (isolation)
- Each database pre-created and initialized with schema
- Backups enabled:
  - Dev: Daily backups, 7-day retention
  - Staging: Daily backups, 14-day retention
  - Prod: Hourly backups, 30-day retention

---

### 3.3 Security Groups & Networking

**EC2 Security Groups:**
- Inbound: Port 22 (SSH) from GitHub Actions IP ranges
- Inbound: Port 80 (HTTP) from anywhere
- Inbound: Port 443 (HTTPS) from anywhere
- Outbound: All traffic (allows connections to SQL Server, external APIs)

**SQL Server Security:**
- EC2 instances can reach SQL Server (firewall rules)
- SQL Server port 1433 NOT exposed to internet
- Encrypted connections (TLS 1.2+)

---

## 4. Database Migrations

### 4.1 Migration File Format

Store migrations in: `Backend/migrations/`

Naming convention: `NNN-description.sql`
- `001-initial-schema.sql` — Initial schema (Users, Accounts, Trades, Goals, Rules tables)
- `002-add-column-to-trades.sql` — Future schema changes
- `003-create-index-on-trades.sql` — Performance improvements

Each file contains:
- BEGIN TRANSACTION
- Schema change statements
- Validation checks
- COMMIT TRANSACTION

### 4.2 Migration Execution

**During deployment:**
1. Connect to target SQL Server
2. Create `__Migrations` tracking table (if not exists)
3. Read all migration files in order
4. For each migration:
   - Check if already applied (in `__Migrations` table)
   - If not applied: execute the file
   - If succeeds: record in `__Migrations` table with timestamp
   - If fails: rollback transaction and STOP
5. Report all applied migrations to deployment log

**Rollback:**
- If migration fails, previous state is intact (transaction rollback)
- Manual intervention required — database is not auto-rolled back, only the failed migration

---

## 5. Secrets & Environment Variables

### 5.1 GitHub Secrets (stored in repository)

All secrets encrypted at rest, visible only during workflow runs:

| Secret Name | Purpose | Dev | Staging | Prod |
|---|---|---|---|---|
| `AWS_DEV_SSH_KEY` | EC2 SSH private key | ✅ | — | — |
| `AWS_STAGING_SSH_KEY` | EC2 SSH private key | — | ✅ | — |
| `AWS_PROD_SSH_KEY` | EC2 SSH private key | — | — | ✅ |
| `DEV_DB_CONNECTION` | SQL Server connection string | ✅ | — | — |
| `STAGING_DB_CONNECTION` | SQL Server connection string | — | ✅ | — |
| `PROD_DB_CONNECTION` | SQL Server connection string | — | — | ✅ |
| `GEMINI_API_KEY` | Google Generative AI key (shared) | ✅ | ✅ | ✅ |
| `JWT_SECRET` | JWT signing key (shared across envs) | ✅ | ✅ | ✅ |

### 5.2 Environment Files (.env)

Generated by GitHub Actions during deployment:

**Backend/.env (injected on each environment):**
```
PORT=5000
SQL_SERVER=<from secret>
SQL_DATABASE=TanalysisDB_Dev (or Staging/Prod)
SQL_TRUST_CERT=true
SQL_AUTHENTICATION=sspi
GEMINI_API_KEY=<from secret>
JWT_SECRET=<from secret>
NODE_ENV=development (or staging/production)
API_URL=http://dev-app.tradequt.com (or staging/prod URL)
```

**Frontend/.env (injected on each environment):**
```
VITE_API_URL=http://dev-app.tradequt.com/api (or staging/prod)
VITE_ENV=development (or staging/production)
```

---

## 6. Testing Requirements

### 6.1 PR Merge Gates

**Must pass to merge:**
- ✅ Linting (backend + frontend) — ESLint, no errors
- ✅ Build (backend + frontend) — No syntax errors, all imports resolve
- ✅ Unit tests (backend + frontend) — All tests pass

**Future (not blocking PRs yet):**
- Integration tests (slower, run after merge in Dev)
- End-to-end tests (UI testing)
- Code coverage thresholds (start with 0%, increase over time)

### 6.2 Test Commands

**Backend:**
```bash
cd Backend
npm run lint          # Run ESLint
npm run build         # Build check (if script exists, else npm install validates)
npm test              # Run Jest or test framework
```

**Frontend:**
```bash
cd Frontend
npm run lint          # Run ESLint
npm run build         # Run Vite build
npm test              # Run Vitest or Jest
```

---

## 7. Deployment Failure & Rollback

### 7.1 When Deployment Fails

**Automatic Actions:**
- GitHub Actions job fails and stops
- Notification sent to Slack/Email
- **Previous version remains running** (no auto-rollback)

**Manual Recovery:**
1. Investigate logs in GitHub Actions UI
2. Fix the issue (code bug, migration error, etc.)
3. Push fix to main (or run deployment again if transient failure)
4. Manually trigger deployment

### 7.2 Database Rollback

**If a migration fails:**
- Transaction is rolled back (schema stays at previous state)
- Application remains on previous code version
- Manual action: DBA inspects what went wrong, fixes migration script, retries

**Prevention:**
- Test all migrations on Dev first
- Review SQL syntax before pushing
- Keep migrations simple and focused

---

## 8. Monitoring & Alerting

### 8.1 Deployment Notifications

**Success:**
- Slack message: "✅ Dev deployment successful (commit: abc123)"
- Include deployed version, timestamp, who merged

**Failure:**
- Slack message: "❌ Dev deployment failed: <error message>"
- Include logs link to GitHub Actions
- Email on Prod deployment failure (critical)

### 8.2 Application Monitoring

**Health Checks:**
- `/api/health` endpoint polled every 5 minutes
- Alerts if endpoint doesn't respond for 10 minutes
- Alerts if database connection fails

**Logs:**
- Application logs stored in `/var/log/tradequt/`
- PM2 restart logs available via `pm2 logs`
- Pushed to CloudWatch (optional future improvement)

---

## 9. Implementation Phases

### Phase 1: Core Pipeline
- GitHub Actions workflows (test, deploy to dev)
- AWS EC2 instances setup (dev, staging, prod)
- SQL Server instances setup (dev, staging, prod)
- Basic deployment scripts

### Phase 2: Safety & Monitoring
- Manual approval gates for Staging/Prod
- Slack/Email notifications
- Health check validation
- Database backup before Prod deployment

### Phase 3: Advanced (Future)
- Docker containerization
- AWS CodeDeploy automation
- Terraform infrastructure as code
- Performance monitoring (CloudWatch)
- Blue-green deployments for zero-downtime

---

## 10. Cost Estimates (AWS)

| Resource | Dev | Staging | Prod | Monthly |
|---|---|---|---|---|
| EC2 t3.micro | $10 | — | — | $10 |
| EC2 t3.small | — | $20 | — | $20 |
| EC2 t3.medium | — | — | $40 | $40 |
| SQL Server (per env) | $30 | $30 | $50 | $110 |
| **Total** | **$40** | **$50** | **$90** | **~$180/month** |

*Note: Assumes on-demand pricing, no reserved instances. Can optimize costs with reserved instances (save ~30%).*

---

## 11. Success Criteria

✅ All PR tests pass before merge allowed  
✅ Dev auto-deploys on every main merge  
✅ Staging/Prod require manual approval  
✅ Database migrations run automatically  
✅ Deployment completes in < 5 minutes  
✅ Health checks validate deployment success  
✅ Team receives notifications on success/failure  
✅ All 3 environments (dev/staging/prod) are isolated with separate databases  

---

## Design Approval

- **Architecture:** GitHub Actions + AWS EC2 + SQL Server instances
- **Environments:** Dev (auto) → Staging (manual) → Prod (manual)
- **Testing:** Lint + Build + Unit Tests (blocks PR merge)
- **Migrations:** Automated per deployment
- **Infrastructure:** 3 EC2 instances, 3 SQL Server instances
- **Phasing:** Phase 1 (core) → Phase 2 (safety) → Phase 3 (advanced)
