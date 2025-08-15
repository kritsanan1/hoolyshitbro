# Application Architecture

This document outlines the technical architecture of the SocialFlow application. The diagram below is created using Mermaid syntax and can be rendered in any compatible viewer.

## System Architecture Diagram

```mermaid
graph TD
    subgraph User Interface (React)
        A[Browser] --> B{React Router};
        B --> P1[Dashboard Page];
        B --> P2[Social Media Page];
        B --> P3[Calendar Page];
        B --> P4[Billing Page];
        
        P1 --> C1[Dashboard Components];
        P2 --> C2[Social Media Components];
        P3 --> C3[Calendar Components];
        P4 --> C4[Billing Components];

        C1 & C2 & C3 & C4 --> H[useApi Hooks];
    end

    subgraph Backend (Supabase)
        H --> E[Edge Functions];
        E --> DB[(Supabase Postgres)];
        Auth[Supabase Auth] --> DB;
        E --> S[Stripe API];
    end

    subgraph External Services
        S[Stripe API];
    end

    A -- Authenticates with --> Auth;
    Auth -- Manages user sessions --> A;

    style A fill:#f3f4f6,stroke:#6b7280
    style S fill:#fde68a,stroke:#ca8a04
    style DB fill:#dbeafe,stroke:#3b82f6
    style Auth fill:#dbeafe,stroke:#3b82f6
    style E fill:#dbeafe,stroke:#3b82f6
```

## Architecture Components

### 1. Frontend (React)

-   **Framework**: Built with **React** and bootstrapped with **Vite** for a fast development experience.
-   **Routing**: **React Router** handles all client-side navigation. The main routes are defined in `src/App.tsx`.
-   **UI Components**: The UI is constructed using **shadcn/ui**, a collection of accessible and reusable components built on top of Radix UI and styled with **Tailwind CSS**.
-   **State Management**: Local component state is managed with React Hooks (`useState`, `useEffect`). For server state and data fetching, custom hooks like `useApi` and `useSubscription` are used.
-   **Icons**: All icons are provided by the **Lucide React** library.

### 2. Backend (Supabase)

-   **Database**: A **PostgreSQL** database hosted by Supabase stores all application data, including user profiles, content, social accounts, and subscription details. Row Level Security (RLS) is enabled on all tables to ensure data privacy.
-   **Authentication**: **Supabase Auth** manages user sign-up, login, and session management. It integrates with the database to link users to their data.
-   **Edge Functions**: Server-side logic is handled by Deno-based Edge Functions. These are used for secure operations, such as communicating with the Stripe API to manage billing sessions and webhooks.

### 3. External Integrations

-   **Stripe**: The primary payment processor for handling user subscriptions. The application communicates with the Stripe API via a secure Supabase Edge Function to create checkout sessions, manage subscriptions, and handle billing portal logic.

## Data Flow

1.  **User Interaction**: A user interacts with a component in the browser (e.g., clicks "Manage Billing").
2.  **API Hook**: The component calls a custom hook (e.g., `useApi` or a specific function like `createPortalSession`).
3.  **Edge Function Invocation**: The hook makes a secure request to a Supabase Edge Function.
4.  **Server-Side Logic**: The Edge Function executes its logic. This may involve:
    -   Querying the Supabase database to retrieve user or subscription data.
    -   Calling an external API (e.g., Stripe) with secret keys.
5.  **Response**: The Edge Function returns a response (e.g., a Stripe Checkout URL or data from the database).
6.  **UI Update**: The frontend hook receives the response, updates the application state, and re-renders the UI to reflect the new data or redirect the user.