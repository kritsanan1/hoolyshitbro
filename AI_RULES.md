# AI Development Rules for CSM Smart Connect

This document provides guidelines for the AI assistant to follow when developing and modifying this application. The goal is to maintain code consistency, quality, and adherence to the established architecture.

## Tech Stack Overview

The application is built with a modern, type-safe, and efficient technology stack:

-   **Frontend Framework**: React 18, bootstrapped with Vite for a fast development experience.
-   **Language**: TypeScript for static typing and improved code quality.
-   **Styling**: Tailwind CSS is used exclusively for styling. The configuration in `tailwind.config.js` includes a custom color palette (e.g., `sage`, `cream`, `warm-blue`) that should be prioritized.
-   **UI Components**: The project uses `shadcn/ui` for its base component library, providing accessible and stylable UI primitives.
-   **Routing**: Client-side routing is handled by `react-router-dom`. All primary routes are defined in `src/App.tsx`.
-   **Icons**: `lucide-react` is the designated library for all icons.
-   **Backend Services**: Supabase is used for backend functionality, including database, authentication, and serverless edge functions (e.g., for Stripe integration).
-   **Payments**: Stripe is integrated via Supabase Edge Functions to handle subscriptions and billing.
-   **Data Fetching**: A custom `useApi` hook and `apiClient` utility in `src/utils/api.ts` are used for communicating with backend APIs.
-   **Date Manipulation**: `date-fns` is the standard library for handling dates and times.

## Library Usage Rules

To maintain consistency, please adhere to the following rules when selecting and using libraries:

1.  **UI Components**:
    -   **ALWAYS** use `shadcn/ui` components for common UI elements (Button, Card, Dialog, Input, etc.).
    -   **DO NOT** create custom components for functionality that already exists in `shadcn/ui`.
    -   Import components from their respective paths within `src/components/ui/`.

2.  **Styling**:
    -   **ALWAYS** use Tailwind CSS utility classes for styling.
    -   **PRIORITIZE** using the predefined theme values from `tailwind.config.js` (e.g., `bg-sage`, `text-warm-blue`).
    -   **AVOID** writing custom CSS files or using inline `style` attributes unless absolutely necessary for a dynamic property that cannot be handled by Tailwind.

3.  **Icons**:
    -   **ONLY** use icons from the `lucide-react` library.
    -   **DO NOT** install or use other icon libraries like Font Awesome or Material Icons.

4.  **Routing**:
    -   All page-level routes **MUST** be defined in `src/App.tsx`.
    -   Use the `useNavigate` hook from `react-router-dom` for programmatic navigation.
    -   New pages should be created in the `src/pages/` directory.

5.  **State Management & Data Fetching**:
    -   For local component state, use React's built-in hooks (`useState`, `useEffect`, `useCallback`).
    -   For fetching data from the API, **ALWAYS** use the `useApi` and `useApiMutation` hooks from `src/hooks/useApi.ts`.
    -   For interacting with Supabase services (auth, subscriptions), use the helper functions in `src/lib/supabase.ts`.
    -   **DO NOT** introduce global state management libraries (like Redux or Zustand) without explicit instruction.

6.  **Date & Time**:
    -   **ALWAYS** use `date-fns` for any date or time formatting and manipulation.
    -   **DO NOT** use other date libraries like Moment.js.

7.  **Forms**:
    -   For simple forms, controlled components with `useState` are sufficient.
    -   If a more complex form solution is needed, `react-hook-form` would be the preferred choice, but do not add it unless requested.

By following these rules, we can ensure the codebase remains clean, maintainable, and consistent.