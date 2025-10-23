# Backend Structure Document

## 1. Backend Architecture

This project uses a modern, full-stack approach where the backend lives alongside the frontend in a Next.js application. Here’s how it’s put together:

- **Next.js API Routes**: All server-side logic is handled in Next.js API endpoints. This keeps frontend and backend in one codebase, simplifying development and deployment.
- **Design Patterns**:
  - **Modular Routing**: We group related API routes into folders (for example, `/api/generate`, `/api/payments`, `/api/webhooks`).
  - **Layered Structure**: Business logic, data access, and external integrations (Replicate.com, Stripe) are separated into different utility files under `/lib` and `/services` (or similar).
- **Support for Scalability and Performance**:
  - Next.js API routes scale automatically on Vercel, handling more traffic without manual server management.
  - Database queries use Drizzle ORM with prepared statements for fast, predictable performance.
  - Serverless functions keep idle cost near zero and spin up quickly under load.
- **Maintainability**:
  - TypeScript everywhere ensures type safety between request handlers, data models, and database schemas.
  - Clear folder structure (`/api`, `/db`, `/lib`, `/components`) makes it easy to find and extend features.

## 2. Database Management

- **Database Technology**:
  - **PostgreSQL** (relational SQL database) for reliable, ACID-compliant storage.
  - **Drizzle ORM** for type-safe interactions between TypeScript and the database.
- **Data Organization**:
  - Entities like **Users**, **Credits**, **Generations**, **Models**, and **Transactions** each get their own table.
  - Data relationships (for instance, each generation record links to one user and one AI model) are enforced via foreign keys.
- **Best Practices**:
  - Use migrations (with Drizzle Kit) to version and apply schema changes incrementally.
  - Store database connection details in environment variables to avoid exposing credentials.
  - Regular backups (daily snapshots) are recommended for production data safety.

## 3. Database Schema

### Human-Readable Overview

1. **Users**
   - id (primary key)
   - email, name, hashed password
   - timestamps (created_at, updated_at)

2. **Credits**
   - id (primary key)
   - user_id (foreign key → Users)
   - balance (integer)
   - updated_at

3. **Generations**
   - id (primary key)
   - user_id (foreign key → Users)
   - model_id (foreign key → Models)
   - prompt or input data
   - status (queued, processing, complete, failed)
   - cost (credits spent)
   - result_url (where the generated media is stored)
   - timestamps

4. **Models**
   - id (primary key)
   - name (e.g., “text-to-video-v1”)
   - description
   - default_cost (credits needed per generation)

5. **Transactions**
   - id (primary key)
   - user_id (foreign key → Users)
   - amount (credits added)
   - provider_id (e.g., Stripe session id)
   - status (pending, success, failed)
   - timestamps

---

### SQL Schema (PostgreSQL)

```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE credits (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  balance INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE models (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  default_cost INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE generations (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  model_id INTEGER REFERENCES models(id) ON DELETE SET NULL,
  prompt TEXT,
  status TEXT CHECK (status IN ('queued','processing','complete','failed')) DEFAULT 'queued',
  cost INTEGER,
  result_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE transactions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  amount INTEGER NOT NULL,
  provider_id TEXT,
  status TEXT CHECK (status IN ('pending','success','failed')) DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

## 4. API Design and Endpoints

We follow a **RESTful** style. All endpoints live under `/app/api` in the Next.js project.

- **/api/auth/**
  - **POST /signup**: Create a new user, initialize credits.
  - **POST /signin**: Authenticate and start a secure session.

- **/api/generate/**
  - **POST /**: Accepts user prompt or uploaded file, checks credit balance, queues a job with Replicate.com, deducts credits, returns a job id.
  - **GET /status?jobId=**: Returns the current status of a generation job.

- **/api/webhooks/replicate/**
  - **POST /**: Replicate.com calls this when a job finishes. We update the generation record (status, result URL).

- **/api/payments/**
  - **POST /create-session**: Creates a Stripe checkout session for credit top-up.
  - **POST /webhook**: Listens for Stripe events (payment success), updates transaction record and user’s credit balance.

- **/api/admin/** (protected)
  - **GET /users**: List all users.
  - **GET /generations**: Fetch all generation records.
  - **GET /transactions**: Fetch all top-up transactions.
  - **POST /models**: Add or update available AI models.

## 5. Hosting Solutions

- **Platform**: Vercel
  - **Why Vercel?**
    - Native support for Next.js API routes.
    - Auto-scaling serverless functions.
    - Built-in CI/CD from Git pushes.
    - Global CDN for static assets and pages.
- **Database Hosting**: Any managed PostgreSQL provider (e.g., Supabase, Heroku Postgres, ElephantSQL)
  - Enables automatic backups, high availability, and easy scaling.
- **Local Development**: Docker Compose with a PostgreSQL container ensures everyone on the team has a consistent environment.

## 6. Infrastructure Components

- **Load Balancer**: Handled by Vercel’s serverless platform—routes requests to functions worldwide.
- **Content Delivery Network (CDN)**: Vercel’s built-in CDN caches static assets and pre-rendered pages close to users.
- **Caching**:
  - HTTP caching on static assets.
  - Optionally, in-memory or Redis caching can be added for frequently read data (like model lists).
- **Containerization**:
  - Docker for local dev ensures parity with production.

## 7. Security Measures

- **Authentication & Authorization**:
  - Uses a secure auth library (e.g., `better-auth` or NextAuth) to handle sessions and tokens.
  - Role-based access: normal users vs. admin routes.
- **Data Encryption**:
  - SSL/TLS everywhere (Vercel endpoints and database connections).
  - Passwords stored as salted hashes.
- **Environment Variables**:
  - All secrets (Replicate API key, Stripe keys, database URL) live in `process.env`, never checked into source control.
- **Input Validation**:
  - Validate and sanitize all user inputs (prompts, file uploads) to prevent injection attacks.
- **Webhooks**:
  - Validate signature headers on incoming webhooks from Stripe and Replicate.com.

## 8. Monitoring and Maintenance

- **Logging**:
  - Use built-in Vercel function logs for serverless calls.
  - Integrate an external logging service (e.g., Sentry or LogRocket) to track errors and performance.
- **Metrics**:
  - Vercel Analytics for request volumes and latencies.
  - Database monitoring via the PostgreSQL provider’s dashboard.
- **Backups & Migrations**:
  - Schedule daily backups for the production database.
  - Use Drizzle Kit for versioned migrations; apply them automatically in CI/CD.
- **Health Checks**:
  - Add simple cron job or uptime-monitor (e.g., UptimeRobot) to ping a `/health` endpoint and alert on failures.

## 9. Conclusion and Overall Backend Summary

This backend brings together Next.js API routes, PostgreSQL with Drizzle ORM, and secure integrations with Replicate.com and Stripe. It’s designed for:

- **Scalability**: Automatic scaling on Vercel and a managed database.
- **Maintainability**: Clear folder structure, type safety, and migrations.
- **Performance**: CDN for static content, serverless functions for dynamic logic.
- **Security**: Proper auth, encrypted connections, and webhook validation.

Unique aspects:

- **One-repo full-stack**: Frontend and backend live together, simplifying development and deployment.
- **Type-safe database layer**: Drizzle ORM keeps code and data schemas in sync.
- **Built-in credit and media history system**: Pre-defined schema and API patterns ready for extension.

With this setup, your team can focus on building the AI media generation features and user flows, while the solid backend foundation handles authentication, data integrity, hosting, and security out of the box.