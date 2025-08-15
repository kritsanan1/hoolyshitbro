# File Structure Documentation

This document provides a complete analysis of the project's file structure, including complexity indicators based on import counts.

-   **Complexity Indicators:**
    -   🟢 **Green (0-3 imports):** Simple, focused component or utility.
    -   🟡 **Yellow (4-7 imports):** Moderately complex, may have multiple responsibilities.
    -   🔴 **Red (8+ imports):** Highly complex, potentially a candidate for refactoring.

---

## Root Directory (`src/`)

| Complexity | File Path     | Description                                                       |
| :--------: | ------------- | ----------------------------------------------------------------- |
|     🟢     | `main.tsx`    | The main entry point for the React application.                   |
|     🔴     | `App.tsx`     | The root component that sets up routing for the entire application. |

## Pages (`src/pages/`)

| Complexity | File Path             | Description                                                                 |
| :--------: | --------------------- | --------------------------------------------------------------------------- |
|     🟡     | `Analytics.tsx`       | The main page for viewing content analytics and performance metrics.        |
|     🟢     | `Billing.tsx`         | The billing page, which renders the BillingDashboard component.             |
|     🔴     | `Calendar.tsx`        | The editorial calendar page for planning and scheduling content.            |
|     🟡     | `Collaboration.tsx`   | The team collaboration page, showing members, projects, and activity.       |
|     🟡     | `Dashboard.tsx`       | The main dashboard, providing an overview of content planning and stats.    |
|     🟡     | `Ideation.tsx`        | The content ideation page with an idea board and topic clusters.            |
|     🟡     | `Library.tsx`         | The content library for managing digital assets.                            |
|     🟢     | `Pricing.tsx`         | The pricing page, which renders the PricingPlans component.                 |
|     🔴     | `SocialMedia.tsx`     | The social media management dashboard.                                      |
|     🟡     | `Strategy.tsx`        | The content strategy page for defining goals and content pillars.           |

## Components (`src/components/`)

### General

| Complexity | File Path             | Description                                   |
| :--------: | --------------------- | --------------------------------------------- |
|     🔴     | `Navigation.tsx`      | The main navigation bar for the application.  |

### Analytics (`src/components/analytics/`)

| Complexity | File Path                  | Description                                                              |
| :--------: | -------------------------- | ------------------------------------------------------------------------ |
|     🟢     | `ChannelAnalytics.tsx`     | Component showing performance metrics for different content channels.    |
|     🟢     | `ContentPerformance.tsx`   | Component displaying the top-performing pieces of content.               |
|     🟢     | `MetricsOverview.tsx`      | An overview of key performance metrics for the analytics page.           |
|     🟡     | `PlanningInsights.tsx`     | Component providing actionable insights for content planning.            |

### Billing (`src/components/billing/`)

| Complexity | File Path                  | Description                                                              |
| :--------: | -------------------------- | ------------------------------------------------------------------------ |
|     🔴     | `BillingDashboard.tsx`     | Displays user's subscription status and billing management options.      |
|     🔴     | `PricingPlans.tsx`         | Displays the available subscription plans and pricing.                   |

### Calendar (`src/components/calendar/`)

| Complexity | File Path                  | Description                                                              |
| :--------: | -------------------------- | ------------------------------------------------------------------------ |
|     🟡     | `CalendarGrid.tsx`         | The grid component for the monthly, weekly, and daily calendar views.    |
|     🔴     | `ContentCard.tsx`          | A draggable card representing a piece of content on the calendar.        |

### Collaboration (`src/components/collaboration/`)

| Complexity | File Path                  | Description                                                              |
| :--------: | -------------------------- | ------------------------------------------------------------------------ |
|     🟡     | `ActivityFeed.tsx`         | A feed showing recent team-wide activity.                                |
|     🟡     | `RecentCollaboration.tsx`  | Displays recent collaborative activities like comments and edits.        |
|     🟢     | `SharedProjects.tsx`       | A list of projects shared among team members.                            |
|     🟡     | `TeamMembers.tsx`          | A list of team members with their roles and status.                      |

### Dashboard (`src/components/dashboard/`)

| Complexity | File Path                  | Description                                                              |
| :--------: | -------------------------- | ------------------------------------------------------------------------ |
|     🟡     | `ContentPillars.tsx`       | Component visualizing the distribution and progress of content pillars.  |
|     🟢     | `QuickActions.tsx`         | A set of quick action buttons for common tasks on the dashboard.         |
|     🟡     | `RecentActivity.tsx`       | A feed showing recent user activities within the application.            |
|     🟢     | `UpcomingDeadlines.tsx`    | A list of upcoming content deadlines.                                    |

### Ideation (`src/components/ideation/`)

| Complexity | File Path                  | Description                                                              |
| :--------: | -------------------------- | ------------------------------------------------------------------------ |
|     🟡     | `IdeaBoard.tsx`            | A Kanban-style board for managing content ideas.                         |
|     🟡     | `IdeaCapture.tsx`          | A modal form for capturing and saving new content ideas.                 |
|     🟢     | `TopicClusters.tsx`        | Component for organizing ideas into thematic topic clusters.             |

### Library (`src/components/library/`)

| Complexity | File Path                  | Description                                                              |
| :--------: | -------------------------- | ------------------------------------------------------------------------ |
|     🟡     | `AssetGrid.tsx`            | Displays library assets in a grid view.                                  |
|     🟡     | `AssetList.tsx`            | Displays library assets in a list view.                                  |
|     🟡     | `FolderTree.tsx`           | A component showing a collapsible folder structure for the library.      |

### Social (`src/components/social/`)

| Complexity | File Path                  | Description                                                              |
| :--------: | -------------------------- | ------------------------------------------------------------------------ |
|     🔴     | `PostingQueue.tsx`         | Shows a list of social media posts scheduled for future publication.     |
|     🔴     | `RecentPosts.tsx`          | Displays recently published social media posts with their analytics.     |
|     🟡     | `SocialAccountCard.tsx`    | A card displaying information about a connected social media account.    |
|     🟡     | `PostComposer.tsx`         | A modal for composing and scheduling new social media posts.             |

### Strategy (`src/components/strategy/`)

| Complexity | File Path                  | Description                                                              |
| :--------: | -------------------------- | ------------------------------------------------------------------------ |
|     🟡     | `ContentBriefs.tsx`        | Component for managing and displaying content briefs.                    |
|     🟡     | `ContentPillarsStrategy.tsx`| Component for defining and managing the content pillar strategy.         |
|     🟡     | `StrategicGoals.tsx`       | Component for tracking progress against strategic content goals.         |

---

## Statistics

-   **Total Files Analyzed:** 43
-   **Complexity Distribution:**
    -   🔴 **High Complexity:** 8 files (19%)
    -   🟡 **Medium Complexity:** 25 files (58%)
    -   🟢 **Low Complexity:** 10 files (23%)