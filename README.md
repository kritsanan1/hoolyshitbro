# Project Name: CSM Smart Connect

## Description
CSM Smart Connect is a cutting-edge Customer Success Management application that integrates social media management, allowing teams to efficiently handle content creation, scheduling, and analytics.

## Primary Goals
- Streamline customer success management and social media activities.
- Provide a unified dashboard for managing tasks, deadlines, and quick actions.
- Enable seamless multi-platform social media posting and scheduling with Ayrshare.
- Offer comprehensive analytics for performance metrics and insights.
- Facilitate team collaboration with shared projects, activity feeds, and strategic planning tools.
- Centralize media and content management with an asset library.
- Utilize AI for content suggestions and insights via Gemini integration.

----------------------------------------------------

## Tech Stack & Environment

**Frontend:** Vite + React 18 + TypeScript + Tailwind CSS + shadcn/ui

**Backend:** Express.js + Node.js + Passport.js (with session management)

**Database:** PostgreSQL with Drizzle ORM

**Target Platform:** Single-Page Application

**Framework Versions & Config:** Latest stable versions

**Deployment Environment:** Replit (for development and production)

**Prerequisites:** Node.js 20.x or higher, PostgreSQL 16, Replit account

----------------------------------------------------

## Stripe Integration Setup

### 1. Stripe Account Setup
1. Create a Stripe account at https://stripe.com
2. Get your API keys from the Stripe Dashboard
3. Create your products and prices in the Stripe Dashboard
4. Update the price IDs in `src/lib/stripe.ts`

### 2. Environment Variables
Copy `.env.example` to `.env` and fill in your Stripe keys:
```
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

### 3. Webhook Configuration
1. In your Stripe Dashboard, go to Webhooks
2. Add endpoint: `https://your-project.supabase.co/functions/v1/stripe-webhook`
3. Select these events:
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`
   - `checkout.session.completed`
4. Copy the webhook secret to your environment variables

### 4. Supabase Edge Functions
Deploy the edge functions to Supabase:
```bash
supabase functions deploy create-checkout-session
supabase functions deploy create-portal-session
supabase functions deploy stripe-webhook
```

### 5. Database Schema
The required Stripe tables are already included in your database schema:
- `stripe_customers`
- `stripe_subscriptions`
- `stripe_orders`
- Views: `stripe_user_subscriptions`, `stripe_user_orders`

----------------------------------------------------

## Requirements & Features

### Core Features:
- Unified dashboard for activities, deadlines, and quick actions.
- Multi-platform social media posting, scheduling, and analytics via Ayrshare.
- Visual content calendar for planning and scheduling.
- Comprehensive analytics for performance metrics and insights.
- Team collaboration tools with shared projects and activity feeds.
- Strategic content planning tools and content pillars.
- Centralized asset library for media and content management.
- AI-powered insights through Gemini integration for content suggestions.

### User Flows
- Users log in to access their personalized dashboard.
- Create and schedule posts across multiple platforms with Ayrshare.
- Collaborate on shared projects, viewing activity feeds and updates.
- Analyze performance metrics through detailed analytics.
- Plan and schedule content visually on the calendar.
- Access the asset library for managing content and media.
- Receive AI-generated insights and suggestions for content strategy.

### Business Rules
- User authentication and session management are handled by Passport.js.
- Access control is implemented to manage user roles and permissions.
- Data integrity and consistency are maintained across all modules.

----------------------------------------------------

## UI/UX Design

### Layout
- Single-page application layout with a main dashboard interface.
- Side navigation for easy access to different modules and features.

### Look & Feel
- Modern, clean design with intuitive navigation.
- Consistent use of Tailwind CSS for styling and responsiveness.

### Pages
- Dashboard
- Social Media Management
- Content Calendar
- Analytics
- Collaboration & Projects
- Asset Library

### Components
- Navigation Bar
- Activity Feed
- Content Editor
- Calendar View
- Analytics Charts

----------------------------------------------------

## Data Model & Supabase Setup

### Database Schema
- Tables for Users, Projects, Posts, Media Assets, Analytics, and Teams.
- Relationships between users and teams, projects, and content.

### Row-Level Security
Enabled by default

### Auth Requirements
- User authentication with roles and permissions managed via Passport.js.
- Session management for user authentication persistence.