# SocialFlow - Content Strategy & Management Platform

SocialFlow is a modern, all-in-one platform designed to help content creators, marketers, and teams plan, create, and analyze their content strategy. It provides tools for social media management, editorial calendaring, ideation, and team collaboration.

## Table of Contents

1.  [Tech Stack](#tech-stack)
2.  [Technical Requirements](#technical-requirements)
3.  [Installation Guide](#installation-guide)
4.  [Development Guidelines](#development-guidelines)
5.  [Deployment Process](#deployment-process)

---

## Tech Stack

-   **Framework**: React 18 (with Vite)
-   **Language**: TypeScript
-   **Styling**: Tailwind CSS with shadcn/ui components
-   **Routing**: React Router DOM
-   **Backend**: Supabase (Database, Auth, Edge Functions)
-   **Payments**: Stripe (integrated via Supabase)
-   **Icons**: Lucide React
-   **Drag & Drop**: React DnD

---

## Technical Requirements

### Prerequisites

-   **Node.js**: `v18.x` or later
-   **npm**: `v9.x` or later (or `yarn` / `pnpm`)
-   **Supabase Account**: A Supabase project is required for backend services.
-   **Stripe Account**: A Stripe account is needed for billing and subscription features.

### Environment Variables

Create a `.env` file in the root of the project by copying the `.env.example` file. Populate it with your credentials.

| Variable                  | Description                                        | Example                                           |
| ------------------------- | -------------------------------------------------- | ------------------------------------------------- |
| `VITE_SUPABASE_URL`       | The unique URL for your Supabase project.          | `https://<project-id>.supabase.co`                |
| `VITE_SUPABASE_ANON_KEY`  | The anonymous (public) key for your Supabase project. | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`          |

---

## Installation Guide

1.  **Clone the repository:**
    ```bash
    git clone <repository-url>
    cd <project-directory>
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Set up environment variables:**
    Create a `.env` file in the project root and add your Supabase credentials as described above.

4.  **Run the development server:**
    ```bash
    npm run dev
    ```
    The application will be available at `http://localhost:5173`.

---

## Development Guidelines

### Code Style

This project follows standard TypeScript and React conventions, enforced by ESLint and Prettier. Please run the linter before committing changes:
```bash
npm run lint
```

### Git Workflow

-   **Branch Naming:** Branches should follow the format `[type]/[ticket-number]-[description]`.
    -   `feat/TICKET-123-add-billing-dashboard`
    -   `fix/TICKET-124-resolve-login-bug`
    -   `docs/TICKET-125-update-readme`

-   **Commits:** Follow the [Conventional Commits](https://www.conventionalcommits.org/) specification.

### Pull Request (PR) Process

1.  Create a new branch from the `main` branch.
2.  Implement your changes and commit them.
3.  Push your branch to the remote repository.
4.  Open a Pull Request against the `main` branch.
5.  Fill out the PR template, including a summary of changes, testing steps, and any relevant screenshots.
6.  Ensure all automated checks (CI) pass.
7.  Assign at least one reviewer. Once approved, the PR can be merged.

---

## Deployment Process

This application is a standard Vite-based React app and can be deployed to any platform that supports static site hosting or Node.js environments.

### Recommended Platforms

-   Vercel
-   Netlify
-   AWS Amplify
-   Render

### General Build Steps

1.  **Build the application:**
    ```bash
    npm run build
    ```
    This command creates a production-ready `dist/` directory.

2.  **Deploy the `dist` directory:**
    Upload the contents of the `dist/` directory to your hosting provider. Configure the provider to serve `index.html` as the entry point and handle client-side routing by redirecting all requests to `index.html`.

### Environment Variables in Production

Ensure that your `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` environment variables are also set in your hosting provider's deployment settings.