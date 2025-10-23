# Project Requirements Document (PRD)

## 1. Project Overview

This project is a web-based platform where users can create rich media—images, videos, and even image-to-video sequences—using AI models. Each user signs up for an account, tops up credits, and spends those credits to generate media through simple text prompts or file uploads. The platform integrates with the Replicate.com API for AI processing and uses a credit-based billing system so users pay only for what they generate.

We’re building this to streamline AI-powered content creation for marketers, designers, educators, and hobbyists who need high-quality media without expensive software or manual editing. The key objectives are: (1) a seamless user experience for signing up, topping up credits via Stripe, and generating media; (2) a robust credit-management system to track and deduct credits accurately; and (3) an admin panel for managing users, transaction history, and AI models. Success means stable authentication, reliable credit handling, and smooth end-to-end media generation.

## 2. In-Scope vs. Out-of-Scope

**In-Scope (Version 1)**

*   User sign-up, sign-in, and session management
*   Credit top-up via Stripe integration and credit deduction logic
*   Three AI generation tools: Text-to-Image, Text-to-Video, Image-to-Video, powered by Replicate.com
*   User dashboard showing generation forms and personal history of outputs
*   Admin panel for viewing and managing users, AI models, generation history, and transactions
*   PostgreSQL database with Drizzle ORM schemas for users, credits, generations, models, and transactions
*   Deployment on Vercel with local development support via Docker

**Out-of-Scope (Later Phases)**

*   Social sharing or collaboration features (team accounts, comments)
*   Mobile app or native integrations
*   Advanced image editing or real-time video previews
*   Multiple payment providers (only Stripe initially)
*   AI model fine-tuning or custom training workflows

## 3. User Flow

A new user visits the landing page, clicks “Sign Up,” and creates an account with email and password. After verifying their email, they log in and land on the dashboard. Here they see their current credit balance and a menu of AI tools. They select, for example, “Text-to-Image,” enter a prompt, and click “Generate.” Behind the scenes, the app checks their credit, calls the Replicate API, deducts credits, and then shows a loading indicator while waiting for the result. Once ready, the generated image appears on-screen and is added to their history.

An existing user returns, logs in, and immediately sees any pending or past jobs in their history. If they need more credits, they click “Top Up,” choose an amount, and complete a Stripe checkout flow. A webhook updates their balance automatically. Users can then pick another AI tool, repeat the prompt-and-generate cycle, and view all their media assets or delete unwanted ones. The admin user follows a similar pattern but accesses a separate “Admin” link to manage platform-wide data.

## 4. Core Features

*   **Authentication & Authorization**: Secure sign-up, sign-in, session handling; role-based access (user vs. admin).

*   **Credit Management**: Track user credits, deduct per generation, top-up via Stripe, atomic transactions.

*   **AI Generation Tools**:

    *   Text-to-Image
    *   Text-to-Video
    *   Image-to-Video

*   **Generation History**: Store each request’s prompt, status, cost, and final media URL.

*   **Admin Panel**: Data tables and forms to view/manage users, AI models, generation logs, and top-up transactions.

*   **API Integration**: Next.js API routes for Replicate.com calls, payment webhooks, and business logic.

*   **Database Layer**: PostgreSQL schemas managed by Drizzle ORM; migrations for version control.

*   **UI Components**: Reusable layouts and components from shadcn/ui and Tailwind CSS.

## 5. Tech Stack & Tools

*   **Frontend**: Next.js (App Router), React, TypeScript
*   **Styling**: Tailwind CSS, shadcn/ui (prebuilt React component library)
*   **Backend**: Next.js API Routes (Node.js + TypeScript)
*   **Authentication**: Better Auth (or NextAuth) for secure sessions
*   **Database**: PostgreSQL, Drizzle ORM (Type-safe SQL)
*   **AI Integration**: Replicate.com API (RESTful HTTP calls)
*   **Payments**: Stripe Checkout & Webhooks
*   **State Management**: React Query or Zustand for handling async data and caching
*   **Development Tools**: Docker (local Postgres), Vercel (deployment)
*   **IDE & Plugins** (optional): VS Code with Cursor or Windsurf for AI pair programming

## 6. Non-Functional Requirements

*   **Performance**:

    *   Page load time under 2 seconds on average internet connections.
    *   API response for credit check and job submission under 300ms.

*   **Scalability**: Deploy on Vercel with auto-scaling serverless functions; database connection pooling.

*   **Security**:

    *   HTTPS everywhere.
    *   Environment variables (.env) for secrets.
    *   OWASP best practices for input validation and XSS/CSRF protection.
    *   PCI compliance for Stripe integration.

*   **Usability & Accessibility**:

    *   Responsive design for desktop and tablet.
    *   A11y compliance (aria-labels, keyboard navigation).

*   **Reliability**:

    *   99.9% uptime target.
    *   Automated retries for webhook processing and API calls.

## 7. Constraints & Assumptions

*   Replicate.com API rate limits and availability are sufficient for expected load.
*   Stripe supports the target regions/currencies for initial launch.
*   Users will have modern browsers (Chrome, Firefox, Safari, Edge).
*   Database migrations will run before deploying any schema changes.
*   Vercel’s serverless environment is used; no dedicated backend server.

## 8. Known Issues & Potential Pitfalls

*   **API Rate Limits**: If Replicate.com throttles requests, implement exponential backoff or queue jobs.
*   **Long-Running Jobs**: AI generations can take tens of seconds—use webhooks or polling with React Query to update status.
*   **Payment Webhook Reliability**: Ensure idempotent handling of Stripe webhooks to avoid duplicate credit top-ups.
*   **Database Transaction Safety**: Wrap credit deduction and history logging in a single transaction to prevent inconsistencies.
*   **Error Handling**: Provide clear user feedback on failures (e.g., “Generation failed, please try again”).
*   **Secret Management**: Never expose API keys or secret tokens on the client side—always keep them in secure environment variables.

*This PRD provides a clear blueprint for both users and developers—including AI models—so that subsequent technical documents can be created without missing details or ambiguity.*
