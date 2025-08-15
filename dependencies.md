# Dependency Guide

This document provides an overview of the key dependencies used in the SocialFlow project.

## Core Dependencies

These packages form the foundation of the application.

| Package             | Description                                             |
| ------------------- | ------------------------------------------------------- |
| `react`             | The core library for building the user interface.       |
| `react-dom`         | Provides DOM-specific methods for React.                |
| `react-router-dom`  | Handles client-side routing and navigation.             |

## Development & Build

These packages are essential for the development workflow, including building, linting, and type-checking.

| Package             | Description                                             |
| ------------------- | ------------------------------------------------------- |
| `vite`              | A modern frontend build tool that provides a fast dev server. |
| `typescript`        | Adds static typing to JavaScript for improved code quality. |
| `eslint`            | A pluggable linter tool for identifying and reporting on patterns. |
| `prettier`          | An opinionated code formatter to ensure consistent style. |
| `tailwindcss`       | A utility-first CSS framework for rapid UI development. |

## UI & Styling

These packages are used to build and style the user interface components.

| Package             | Description                                             |
| ------------------- | ------------------------------------------------------- |
| `shadcn-ui`         | A collection of reusable UI components built with Radix UI and Tailwind CSS. |
| `lucide-react`      | A library of simply beautiful and consistent icons.     |
| `tailwindcss-animate` | A Tailwind CSS plugin for adding enter/exit animations. |

## Backend & Data

These packages handle communication with backend services.

| Package             | Description                                             |
| ------------------- | ------------------------------------------------------- |
| `@supabase/supabase-js` | The official JavaScript client for interacting with Supabase. |

## Utilities

These packages provide helpful utilities for common tasks.

| Package             | Description                                             |
| ------------------- | ------------------------------------------------------- |
| `date-fns`          | A modern JavaScript date utility library.               |
| `react-dnd`         | A library for building complex drag-and-drop interfaces. |
| `react-dnd-html5-backend` | The HTML5 backend for React DnD.                    |