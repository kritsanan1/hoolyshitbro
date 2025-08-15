# Scripts Documentation

This document provides a reference for the `npm` scripts available in `package.json`.

| Script    | Description                                         | Parameters | Example         | Troubleshooting                                                              |
| --------- | --------------------------------------------------- | ---------- | --------------- | ---------------------------------------------------------------------------- |
| `dev`     | Starts the Vite development server with Hot Module Replacement (HMR). | None       | `npm run dev`   | - **Port in use:** Ensure no other process is running on the default port (5173). |
| `build`   | Compiles and bundles the application for production.  | None       | `npm run build` | - **TypeScript errors:** Fix any type errors before building.                |
| `lint`    | Runs the ESLint checker across the entire codebase.   | None       | `npm run lint`  | - **Linting errors:** Address the reported issues to maintain code quality.  |
| `preview` | Starts a local server to preview the production build from the `dist` directory. | None       | `npm run preview` | - **404 errors:** Ensure you have run `npm run build` successfully first.    |