# PRJUSD Portal

## Overview
PRJUSD Portal is a PBIS-aligned school safety and incident management platform for K-12 education. It enables staff to manage Office Discipline Referrals (ODRs), track interventions, access ODR analytics and equity reports, and integrate with Aeries SIS. Key features include digital hall passes, no-contact student safety enforcement, a PBIS rewards store, SEL check-ins, attendance tracking, announcements, event management, positive behavior recognition, CICO tracking, at-risk alerts, an academic calendar, and a universal task management system. The platform also includes a comprehensive IT Operations Hub for help desk ticketing, asset management, site/room inventory, fines, device assignments, time/mileage tracking, asset audits, compliance reviews, and classroom loaners. It supports role-based access control with seven distinct user roles and a configurable permission matrix.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend
The frontend is built with React 18 and TypeScript, using Vite for bundling. Wouter handles client-side routing, and TanStack React Query manages server state. UI components are from shadcn/ui, styled with Tailwind CSS, and animations are handled by Framer Motion. Forms use React Hook Form with Zod for validation. Protected routes ensure authentication.

### Backend
The backend runs on Node.js with Express and TypeScript, executed via `tsx` in development. It exposes RESTful APIs defined declaratively with Zod schemas for type-safe input validation and response typing. A custom build script uses esbuild for the server and Vite for the client.

### Shared Code
A `shared/` directory contains common definitions:
- `shared/schema.ts`: Drizzle ORM table schemas and Zod insert schemas, serving as the single source of truth for database types.
- `shared/routes.ts`: API endpoint contracts with Zod schemas for type safety between client and server.
- `shared/models/auth.ts`: Defines `users` and `sessions` tables for Replit Auth.

### Data Storage
The application uses PostgreSQL with Drizzle ORM for data persistence. Schema management is handled by `drizzle-kit`. Key tables store information related to users, profiles, students, incidents, interventions, hall passes, SEL check-ins, attendance, announcements, calendar events, tasks, and all modules within the IT Operations Hub. Denormalized columns have been removed to ensure data integrity, relying on JOIN queries for data retrieval. PostgreSQL enums are used extensively for standardized data types.

### Background Services
- **Task Generator**: Automatically creates daily recurring tasks based on the academic calendar.
- **Email Reminder Service**: Sends configurable email reminders using a pluggable provider interface.
- **Scheduler**: Executes timed jobs, such as task generation and email reminders, at predefined intervals.

### Authentication & Authorization
Replit Auth via OpenID Connect (OIDC) is used for authentication, with PostgreSQL-backed sessions managed by `express-session` and Passport.js. User data is upserted on login. Authorization is role-based, enforced by a `requireAuth` middleware and configurable via an editable permission matrix stored in the `role_permissions` table.

### Storage Layer
A repository pattern is implemented via an `IStorage` interface, with `DatabaseStorage` handling all CRUD operations using Drizzle ORM.

## External Dependencies

### Database
- **PostgreSQL**: Primary database for all application data and session storage.

### Authentication
- **Replit Auth (OIDC)**: Handles user authentication.

### SIS Integration
- **Aeries API**: Optional integration for syncing student data.

### Key NPM Packages
- `drizzle-orm`, `drizzle-kit`
- `express`, `express-session`
- `passport`, `openid-client`
- `connect-pg-simple`
- `@tanstack/react-query`
- `recharts`
- `framer-motion`
- `zod`, `drizzle-zod`
- `react-hook-form`, `@hookform/resolvers`
- `wouter`
- `date-fns`

### Environment Variables
- `DATABASE_URL`
- `SESSION_SECRET`
- `REPL_ID`
- `ISSUER_URL`