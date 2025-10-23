# Frontend Guideline Document

This document outlines the frontend architecture, design principles, and technologies used in the Multi-AI Media Platform project. It’s written in straightforward language so that anyone—technical or not—can understand how the frontend is set up and why certain choices were made.

## 1. Frontend Architecture

### Overview
We use Next.js with React and TypeScript to build the user-facing parts of the platform. This combination gives us:

- **Server-Side Rendering (SSR) and Static Generation** for fast page loads and good SEO.
- **App Router** from Next.js to organize pages and API routes in a single folder structure.
- **TypeScript** to catch bugs early and keep the codebase maintainable as it grows.

### How It Supports Our Goals
- Scalability: We can add new pages and tools (like Text-to-Image, Text-to-Video) by dropping files into the `app/` folder.
- Maintainability: TypeScript types and modular folders make it easy to find and update code without side effects.
- Performance: Next.js optimizes code splitting and bundles only what’s needed for each page.

## 2. Design Principles

1. **Usability**: Interfaces should be clear and intuitive. We favor simple forms, clear feedback messages, and consistent interaction patterns.
2. **Accessibility**: We follow best practices (ARIA roles, proper labels, keyboard navigation) so everyone—including users with disabilities—can use the platform.
3. **Responsiveness**: Layouts adapt smoothly to mobile, tablet, and desktop screens using a mobile-first approach.
4. **Consistency**: Reusing shared components keeps look and feel uniform across dashboards and admin panels.

We apply these principles by building on a shared component library (`shadcn/ui`) and by testing on different devices early in development.

## 3. Styling and Theming

### Styling Approach
- **Tailwind CSS**: A utility-first CSS framework. We write class names (e.g., `bg-indigo-600`, `p-4`, `rounded-md`) directly in our JSX.
- **Component Library**: We use `shadcn/ui`, which is built on Tailwind. It provides accessible, pre-styled building blocks.

### Theming
- We define colors, spacing, and breakpoints in `tailwind.config.js`. This ensures a consistent look and feel.
- To support dark mode or other custom themes, we use Tailwind’s built-in `dark:` variants.

### Visual Style
- **Overall Style**: Modern flat design—clean edges, minimal shadows, and bold accent colors.
- **Glassmorphism Touch**: On modals and cards, we use a subtle frosted-glass effect (`backdrop-filter: blur(10px)`) to give depth without clutter.

### Color Palette
| Role          | Color Value  | Tailwind Name      |
|---------------|--------------|--------------------|
| Primary       | #4F46E5      | indigo-600         |
| Primary Light | #6366F1      | indigo-500         |
| Secondary     | #10B981      | emerald-500        |
| Background    | #F9FAFB      | gray-50            |
| Surface       | #FFFFFF      | white              |
| Text Primary  | #111827      | gray-900           |
| Text Secondary| #6B7280      | gray-500           |
| Accent        | #F97316      | orange-500         |

### Typography
- **Font Family**: Inter (sans-serif) for a clean, modern look.
- **Headings**: Bold weights (700) for clarity.
- **Body Text**: Regular weights (400) for readability.

## 4. Component Structure

### Organization
- **`/components/ui/`**: Shared UI pieces (buttons, inputs, cards).
- **`/components/data-table.tsx`**: A reusable table for lists (users, history, transactions).
- **`/app/(dashboard)/`**: Layout and pages for the user dashboard.
- **`/app/(admin)/`**: Layout and pages for the admin panel.

### Reuse and Modularity
- Each component lives in its own folder with its styles, types, and tests.
- We follow a flat folder structure to avoid deep nesting, making imports straightforward.
- Props interfaces define required data for each component, enforcing consistency.

## 5. State Management

### Approach
- **React Query**: For data fetching, caching, and background updates. Ideal for long-running AI tasks and polling webhook results.
- **Zustand**: For simple client-side state (e.g., UI toggles, modals) when global state is needed.

### Sharing State
- Server state (API data) is managed by React Query. It provides hooks like `useQuery` and `useMutation` so that components always show fresh data.
- Local UI state lives in small, focused stores created by Zustand, avoiding prop drilling.

## 6. Routing and Navigation

- We use **Next.js App Router**. File-based routing means adding a file like `app/dashboard/page.tsx` automatically creates `/dashboard`.
- **Protected Routes**: We wrap pages in an auth-checking layout so only signed-in users see certain sections.
- **Link Component**: Next.js `Link` prefetches pages for faster navigation.

Navigation flows:
1. Public pages (landing, signin, signup)
2. `/dashboard` for user tools and history
3. `/admin` for management screens (only admins)

## 7. Performance Optimization

- **Code Splitting**: Next.js automatically splits code per page.
- **Lazy Loading**: We lazy-load heavy components (e.g., video preview players) with dynamic imports.
- **Image Optimization**: Next.js `Image` component delivers resized and compressed images.
- **CSS Purging**: Tailwind removes unused CSS classes in production builds, keeping the bundle small.

These strategies make pages load quickly and keep the app responsive, even on slower networks.

## 8. Testing and Quality Assurance

### Testing Strategies
1. **Unit Tests**: Using Jest and React Testing Library to test components in isolation.
2. **Integration Tests**: Verifying that components work together (e.g., form + API call).
3. **End-to-End (E2E) Tests**: Using Cypress to simulate real user flows (sign-up, generate AI media, top-up credits).

### Tooling
- **Jest** for fast, reliable unit testing.
- **React Testing Library** to encourage testing from a user’s perspective.
- **Cypress** for browser-based E2E scenarios.
- **ESLint** and **Prettier** to enforce code style and catch errors early.

## 9. Conclusion and Overall Frontend Summary

This frontend setup brings together a modern stack—Next.js, React, TypeScript, Tailwind CSS, and React Query—to deliver a fast, maintainable, and user-friendly platform. Key takeaways:

- **Scalability**: A clear folder structure and file-based routing let us add new AI tools and admin pages with minimal friction.
- **Maintainability**: TypeScript and shared UI components reduce bugs and keep the user interface consistent.
- **Performance**: Built-in optimizations from Next.js and Tailwind ensure a smooth experience for all users.
- **Quality**: A strong testing suite and linting tools help us catch issues early and keep the codebase healthy.

By following these guidelines, the team can confidently build and scale the Multi-AI Media Platform, delivering a polished and reliable experience to both end users and administrators.