# PRJUSD Portal

## Overview

PRJUSD Portal is a PBIS-aligned school safety and incident management platform designed for K-12 education. It allows staff to log ODR-standard Office Discipline Referrals (ODRs), track interventions, view ODR analytics dashboards with drill-down filtering, generate equity reports, and optionally integrate with the Aeries Student Information System (SIS). The application uses role-based access control with seven tiers: Teacher, Site Leader (formerly Office Staff), District Admin, Student, Site Clerical, Site Security, and Site SEL.

### ODR-Related Features
- **Office Discipline Referral (ODR) Form**: Structured Who/What/When/Where entry with standardized fields (location, motivation, admin action, time of day, others involved)
- **ODR Reports Dashboard** (`/analytics`): Filterable analytics with reports by problem behavior, location, time of day, day of week, monthly trend, possible motivation, and top students
- **Equity Reports**: Disproportionality analysis by race/ethnicity, gender, IEP status, and grade level (district admin only)
- **Drill-Down Filters**: Date range, behavior type, location, motivation, grade-level filtering across all reports
- **Student Demographics**: Gender, ethnicity, IEP status, and EL status tracked for equity analysis

### Campus Management Features
- **Digital Hall Passes** (`/hall-passes`): Issue, monitor, and return digital hall passes with real-time elapsed time tracking, auto-refresh timer, and destination tracking
- **No-Contact Safety** (`/no-contact`): Manage no-contact student pairs with automatic enforcement during hall pass issuance, conflict detection, and safety alerts
- **PBIS Rewards Store** (`/rewards`): Catalog of redeemable rewards, point balance tracking (positive behaviors earned minus redemptions spent), and redemption management
- **SEL Check-Ins** (`/sel-checkins`): Staff dashboard for social-emotional wellness monitoring with priority students tab (urgency scoring), IEP/504/CICO badges, "I need to talk to someone" tracking with required reasons, follow-up task assignment to staff, mood trend visualization. Public student-facing check-in form at `/sel-checkin` (no auth required) with Student ID entry, 5-level mood selection, optional "I need to talk to someone" with required reason field, and 7-language translation (English, Spanish, Vietnamese, Tagalog, Chinese, Korean, Arabic).
- **Attendance Tracking** (`/attendance`): Period-by-period attendance recording with tardy tracking, excused/unexcused status, and daily attendance summaries
- **Announcements** (`/announcements`): School-wide announcements with priority levels (low/normal/high/urgent), target grades, and expiration dates
- **Event Check-Ins** (`/events`): Event management and student check-in tracking for assemblies, activities, field trips, and meetings
- **Positive Behaviors** (`/positive-behaviors`): PBIS positive behavior recognition with point awards and leaderboard
- **CICO Tracking** (`/cico`): Check-In/Check-Out Tier 2 intervention plans with daily reports and goal tracking
- **At-Risk Alerts** (`/alerts`): Automated student risk identification based on referral patterns
- **Academic Calendar** (`/calendar`): Admin-managed school year calendar using academic year format (2025-2026, July 1 - June 30) with day type classification (school day, PD day, holiday, vacation, minimum day) for task scheduling; monthly grid view with click-to-edit and academic year label, bulk date range setting, two-step PDF calendar upload (select academic year first, then review/approve parsed events with conflict detection for existing data), list view with academic year navigation, and individual/bulk event approval for imports
- **Tasks Module** (`/tasks`): Dedicated task management page with role-based visibility (teachers see own tasks, site leaders/site clerical see site tasks, district admins see all tasks). Filters for status, task type, due date range. Summary stats for open, overdue, and completed tasks. Task editing with due date validation against school calendar, status updates, and due date change audit log visible to site leaders and district admins.
- **Universal Task System**: Cross-module task management integrated into Dashboard and Tasks module. Task types: SEL follow-up, CICO check-in, PBIS points, SEL link share, custom. Features: overdue prioritization, site-based manager view, automatic recurring task generation on school days, pluggable email reminder service (console logging by default), legacy SEL task bridging
- **Permission Matrix** (`/settings`): Editable permission matrix for District Admins with toggle switches. 24 default features across 7 roles. Stored in `role_permissions` table with feature+role+allowed columns. Changes cascade immediately.

### IT Operations Hub Features
- **IT Help Desk** (`/it/tickets`): Full ticketing system with create/list/detail views, status workflow (new/open/in_progress/pending_approval/on_hold/resolved/closed/cancelled), priority levels, category filtering, timeline with comments, SLA configuration
- **Asset Management** (`/it/assets`): Comprehensive asset tracking with asset tags, serial numbers, types (chromebook/laptop/desktop/iPad/projector/printer/network/peripheral), status tracking, manufacturer/model, purchase cost, warranty dates, timeline events, custom fields
- **Sites & Rooms** (`/it/sites-rooms`): District site management with site types (elementary/middle/high/continuation/district_office), room inventory with room types, projector/smartboard/bookable flags, capacity tracking
- **Fines Management** (`/it/fines`): Device damage/loss/late-return/theft fine tracking with payment recording, outstanding/collected totals, status workflow (pending/partial/paid/waived/sent_to_collections)
- **Device Assignments** (`/it/devices`): Device checkout/return tracking, batch session operations (checkout/check-in/audit/transfer), assignment status and condition tracking
- **Time & Mileage** (`/it/time-mileage`): Staff time entry logging with work types (repair/setup/maintenance/training/meeting/travel), mileage tracking between sites with approval workflow
- **Asset Audits** (`/it/audits`): Inventory audit sessions with barcode scanning, matched/missing/unexpected result categorization, real-time scan recording
- **Compliance Reviews** (`/it/compliance`): CIPA/E-Rate/FERPA/COPPA compliance tracking with review types, due dates, status workflow, findings documentation
- **Classroom Loaners** (`/it/loaners`): Temporary device loan management with checkout/return workflow, overdue tracking, reason documentation
- **IT Calendar & Room Reservations** (`/it/calendar`): IT event scheduling (meetings/maintenance/deployments/training) and room reservation system with attendee counts

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript, bundled by Vite
- **Routing**: Wouter (lightweight client-side router)
- **State Management**: TanStack React Query for server state; no global client state library
- **UI Components**: shadcn/ui (New York style) built on Radix UI primitives, styled with Tailwind CSS and CSS variables for theming
- **Charts**: Recharts for analytics dashboards
- **Animations**: Framer Motion for page transitions and micro-interactions
- **Forms**: React Hook Form with Zod resolvers for validation
- **Path Aliases**: `@/` maps to `client/src/`, `@shared/` maps to `shared/`
- **Protected Routes**: `ProtectedRoute` component checks auth state via `useAuth` hook and redirects unauthenticated users to the landing page

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript, executed via `tsx` in development
- **API Pattern**: RESTful endpoints under `/api/`, defined declaratively in `shared/routes.ts` with Zod schemas for input validation and response typing
- **Build**: Custom build script using esbuild for server bundle and Vite for client bundle. Server outputs to `dist/index.cjs`, client to `dist/public/`
- **Dev Server**: Vite dev server runs as middleware on the Express server with HMR support

### Shared Code (`shared/` directory)
- **Schema**: `shared/schema.ts` defines all Drizzle ORM table schemas and Zod insert schemas. This is the single source of truth for database types used by both frontend and backend.
- **Routes**: `shared/routes.ts` defines API endpoint contracts (method, path, input/output Zod schemas) shared between client and server for type safety.
- **Auth Models**: `shared/models/auth.ts` defines the `users` and `sessions` tables required by Replit Auth.

### Data Storage
- **Database**: PostgreSQL via `node-postgres` (pg) driver
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Management**: `drizzle-kit push` for schema migrations (no migration files needed for dev)
- **Key Tables**: `users`, `sessions` (auth), `profiles` (role/title/site), `students`, `incidents`, `interventions`, `aeries_config`, `positive_behaviors`, `cico_plans`, `cico_daily_reports`, `hall_passes`, `no_contact_pairs`, `no_contact_alerts`, `rewards_catalog`, `rewards_redemptions`, `sel_checkins`, `sel_follow_up_tasks`, `attendance_records`, `announcements`, `events`, `event_checkins`, `school_calendar`, `tasks`, `email_reminder_log`, `role_permissions`, `task_due_date_changes`, `calendar_uploads`, `devices`, `aup_documents`, `aup_signatures`, `insurance_plans`, `custom_roles`, `it_sites`, `it_rooms`, `it_users`, `assets`, `asset_custom_field_definitions`, `asset_custom_field_values`, `asset_timeline_events`, `asset_files`, `asset_links`, `asset_schedules`, `asset_tag_history`, `asset_room_history`, `duplicate_asset_tag_log`, `it_tickets`, `ticket_approvals`, `ticket_followers`, `ticket_timeline`, `ticket_emails`, `parts_labor`, `sla_configs`, `fines`, `fine_payments`, `fine_adjustments`, `time_entries`, `mileage_entries`, `audit_sessions`, `audit_scans`, `audit_logs`, `sync_configs`, `insurance_policies`, `aup_templates`, `it_aup_signatures`, `device_assignments`, `batch_sessions`, `classroom_loaners`, `zoom_meetings`, `zoom_chat_messages`, `zoom_phone_logs`, `it_calendar_events`, `room_reservations`, `compliance_reviews`, `funding_restrictions`
- **Enums**: PostgreSQL enums for `user_role`, `incident_type`, `intervention_type`, `incident_location`, `incident_motivation`, `admin_action`, `time_of_day`, `pass_status`, `pass_destination`, `mood_scale`, `attendance_status`, `announcement_priority`, `event_type`, `consequence_status`, `pbis_expectation`, `cico_status`, `sel_task_status`, `calendar_day_type`, `task_type`, `task_status`, `device_status`

### Background Services
- **Task Generator** (`server/taskGenerator.ts`): Auto-creates daily recurring tasks (CICO check-ins, SEL link shares, weekly PBIS reviews) on school days based on calendar configuration
- **Email Reminder Service** (`server/emailReminder.ts`): Pluggable email provider interface with ConsoleEmailProvider default; sends day-before, day-of, and manager overdue digest reminders
- **Scheduler** (`server/scheduler.ts`): 60-second interval check for timed job execution (task generation at 6 AM, morning reminders at 7 AM, overdue digest at 4 PM); started automatically on server boot

### Authentication & Authorization
- **Auth Provider**: Replit Auth via OpenID Connect (OIDC)
- **Session Storage**: PostgreSQL-backed sessions using `connect-pg-simple`
- **Session Library**: `express-session` with Passport.js
- **Auth Flow**: Users authenticate through `/api/login`, sessions are stored in the `sessions` table, user data is upserted into the `users` table on login
- **Authorization**: Role-based access control with 7 roles (teacher, site_leader, district_admin, student, site_clerical, site_security, site_sel) implemented via `profiles` table and `role_permissions` table. The `requireAuth` middleware on the server enforces authentication on all API routes. Editable permission matrix allows district admins to toggle feature access per role.
- **Critical Note**: The `users` and `sessions` tables in `shared/models/auth.ts` are mandatory for Replit Auth and must not be dropped.

### Storage Layer
- **Pattern**: Repository pattern via `IStorage` interface in `server/storage.ts`
- **Implementation**: `DatabaseStorage` class implements all CRUD operations using Drizzle ORM queries
- **Extends**: `IAuthStorage` interface for auth-specific user operations

## External Dependencies

### Database
- **PostgreSQL**: Required. Connection via `DATABASE_URL` environment variable. Used for all application data and session storage.

### Authentication
- **Replit Auth (OIDC)**: Uses `ISSUER_URL` (defaults to `https://replit.com/oidc`) and `REPL_ID` environment variables. Requires `SESSION_SECRET` for session encryption.

### SIS Integration
- **Aeries API**: Optional integration for syncing student data and incidents with the Aeries Student Information System. Configuration stored in the `aeries_config` table (base URL, API key, school code).

### Key NPM Packages
- `drizzle-orm` / `drizzle-kit` — ORM and schema tooling
- `express` / `express-session` — HTTP server and sessions
- `passport` / `openid-client` — Authentication
- `connect-pg-simple` — PostgreSQL session store
- `@tanstack/react-query` — Client-side data fetching/caching
- `recharts` — Data visualization
- `framer-motion` — Animations
- `zod` / `drizzle-zod` — Schema validation
- `react-hook-form` / `@hookform/resolvers` — Form handling
- `wouter` — Client-side routing
- `date-fns` — Date formatting

### Environment Variables Required
- `DATABASE_URL` — PostgreSQL connection string
- `SESSION_SECRET` — Secret for session encryption
- `REPL_ID` — Provided by Replit environment
- `ISSUER_URL` — OIDC issuer (defaults to Replit's)