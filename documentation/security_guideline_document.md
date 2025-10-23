# Security Guidelines for Multi-AI Media Platform

## 1. Purpose and Scope

These guidelines define the security requirements and best practices for developing, deploying, and operating the Multi-AI Media Platform. By following these principles, you ensure that user data and AI models are protected against threats, maintain regulatory compliance, and deliver a trustworthy experience.

Applicable Components:
- Next.js frontend (App Router) & API routes
- Better Auth authentication layer
- PostgreSQL database with Drizzle ORM
- Dockerized local development environment
- Vercel or equivalent hosting
- Third-party integrations (Replicate.com, Stripe)

## 2. Core Security Principles

1. Security by Design: Embed security in every phase—design, implementation, and deployment.
2. Least Privilege: Grant services, API routes, and database users only the permissions they require.
3. Defense in Depth: Layer controls—network, application, database, and secrets management.
4. Input Validation & Output Encoding: Treat all external data as untrusted; validate server-side.
5. Fail Securely: Don’t leak internal details. Default to the safest state upon failure.
6. Secure Defaults: Ship configurations with maximum security turned on.
7. Simplicity: Favor clear, maintainable controls over complex mechanisms.

## 3. Authentication & Access Control

- Enforce strong password policies (min. 12 characters, mixed case, digits, symbols).
- Store passwords with Argon2 or bcrypt + unique salt.
- Use Better Auth for session management; configure:
  - HttpOnly, Secure, SameSite=strict cookies.
  - Idle and absolute session timeouts.
  - CSRF tokens on state-changing endpoints.
- Implement Role-Based Access Control (RBAC):
  - Define `user` vs. `admin` roles in the database schema.
  - Enforce server-side role checks on each Next.js API route.
- Consider optional MFA (e.g., TOTP) for all admin accounts.

## 4. Input Handling & Processing

- Validate all API parameters with a schema validator (e.g., Zod):
  - Prompt text: length, character set.
  - Filenames: allowed extensions, no path traversal.
  - Numeric values: range checks (e.g., credit deduction amounts).
- Use parameterized queries via Drizzle ORM to prevent SQL injection.
- Sanitize any dynamic HTML or Markdown before rendering in React components.
- Validate redirect targets against a whitelist to block open redirects.
- Secure file uploads:
  - Check MIME type and file size limits.
  - Scan for malware if feasible.
  - Store outside of `public/` or use a private S3 bucket.

## 5. Data Protection & Privacy

- Transport encryption: Require HTTPS (TLS 1.2+) for all frontend and API traffic.
- At rest encryption:
  - Enable encryption on PostgreSQL volumes (e.g., disk-level encryption).
  - Secure backups with encryption.
- Sensitive data:
  - Never log or expose API keys, JWT secrets, or user PII.
  - Mask or hash PII in logs and error messages.
- Secrets management:
  - Store database credentials, Stripe keys, and Replicate API keys in a vault or environment variables on Vercel.
  - Do not commit `.env` to version control.
- Comply with GDPR/CCPA:
  - Allow users to view, export, and delete their data.

## 6. API & Service Security

- Require authorization on every `/app/api/*` route. Return 401/403 for unauthorized requests.
- Validate JWTs or session tokens for authenticity and expiration.
- Implement rate limiting (e.g., 100 requests/min per IP) to mitigate brute-force and DDoS.
- Use restrictive CORS policies—allow only your frontend origin.
- Return minimal data—avoid exposing internal IDs or sensitive fields.
- Follow RESTful conventions: use POST for actions with side effects (generate, payments), GET for safe fetches.
- Version your API (`/v1/generate`, `/v1/payments`) to ease future changes.

## 7. Web Application Security Hygiene

- Security headers:
  - Content-Security-Policy: restrict scripts, frames, and styles to trusted sources.
  - Strict-Transport-Security: `max-age=63072000; includeSubDomains; preload`.
  - X-Content-Type-Options: `nosniff`.
  - X-Frame-Options: `DENY`.
  - Referrer-Policy: `same-origin`.
- Protect against CSRF on forms and state-changing fetch calls using anti-CSRF tokens.
- Secure cookies: `HttpOnly; Secure; SameSite=Strict`.
- Avoid storing sensitive tokens in `localStorage` or `sessionStorage`.
- Use Subresource Integrity (SRI) on any CDN-loaded scripts/styles.

## 8. Infrastructure & Configuration Management

- Docker:
  - Use minimal base images (e.g., `node:18-alpine`).
  - Regularly rebuild images to pick up security patches.
- Vercel / Production:
  - Disable debug mode and stack traces in production.
  - Rotate secrets on environment variable changes.
- Harden servers:
  - Close unused ports.
  - Update OS, Node.js, and dependencies frequently.
- File permissions:
  - Owner-only writes for config and credential files.

## 9. Dependency Management

- Maintain a `package-lock.json` or `yarn.lock`.
- Regularly scan dependencies with SCA tools (e.g., GitHub Dependabot, Snyk).
- Audit for high-severity CVEs and update promptly.
- Limit dependencies to what you need—remove unused packages.

## 10. Secure Development & CI/CD

- Enforce pull request reviews with a security checklist.
- Automate linting (ESLint) and vulnerability scans in CI.
- Run unit and integration tests for:
  - Credit deduction logic under concurrent requests.
  - Payment webhook processing.
  - Access control (RBAC) on all endpoints.
- Deploy via an automated pipeline that fails on security policy violations.

## 11. Monitoring, Logging, and Incident Response

- Centralize logs (e.g., Logflare, Datadog) with redaction of sensitive fields.
- Alert on:
  - Repeated login failures.
  - Unusual API rate spikes.
  - Payment webhook errors.
- Define an incident response plan:
  - Triage, containment, eradication, recovery, and post-mortem.

---

By strictly adhering to these guidelines, you will build a robust, maintainable, and secure Multi-AI Media Platform that protects user data, AI assets, and your company’s reputation.