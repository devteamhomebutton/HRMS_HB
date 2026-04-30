# Folio HR

A modern, full-stack Human Resource Management System built for growing teams. Phase 1 delivers three production-ready modules — People (employee directory + onboarding workflows), Attendance (check-in/out, calendar, team view), and a unified Dashboard — all wired to a real database with role-based authentication and an AI Copilot powered by Anthropic Claude.

---

## Quick Start

### Prerequisites
- Node.js 22+
- pnpm (`npm install -g pnpm`)
- Git

### Setup

```bash
# 1. Install dependencies
pnpm install

# 2. Configure environment
cp .env.example .env.local
# Edit .env.local — at minimum set AUTH_SECRET (see below)

# 3. Set up database and seed demo data
pnpm db:migrate
pnpm db:seed

# 4. Start the development server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| **Admin / HR Manager** | `admin@folio.hr` | `admin123` |
| **Employee** | `employee@folio.hr` | `employee123` |

The Admin account has access to all modules including Settings and team views.
The Employee account has a restricted view (no Settings, no team Attendance).

---

## Environment Variables

```bash
# Required — generate with: openssl rand -base64 32
AUTH_SECRET="your-secret"

# Database (SQLite default, PostgreSQL for production)
DATABASE_URL="file:./dev.db"

# Optional — enables AI Copilot features
ANTHROPIC_API_KEY="sk-ant-..."
```

### Getting an Anthropic API Key

1. Go to [https://console.anthropic.com](https://console.anthropic.com)
2. Create an account or log in
3. Navigate to **API Keys** and create a new key
4. Add it to `.env.local` as `ANTHROPIC_API_KEY`

The app works without the API key — the AI Copilot widget will show an error message when queried.

---

## Switching from SQLite to PostgreSQL

Change one line in `.env.local`:

```bash
# SQLite (default, zero config)
DATABASE_URL="file:./dev.db"

# PostgreSQL (production)
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/folio_hr?schema=public"
```

Then run `pnpm db:migrate` to apply migrations to the new database.

---

## What's Built (Phase 1)

| Module | Features |
|--------|---------|
| **Auth** | Login, protected routes, role-based UI (ADMIN/HR/MANAGER/EMPLOYEE) |
| **App Shell** | Fixed sidebar (240px), navy header, responsive layout |
| **People** | Employee directory, search + filter, add person, profile view |
| **Onboarding** | Template-based checklists, phase tabs (Pre-joining/Day 1/Week 1/Month 1), task toggle |
| **Attendance** | Check-in/out widget with GPS, monthly calendar, team view, stats |
| **Dashboard** | Profile card, time tracker, leave stats, announcements, to-do, birthdays, attendance calendar |
| **Settings** | Custom fields, departments, hierarchy, attendance shifts |
| **AI Copilot** | Floating chat widget with policy Q&A, onboarding suggestions, anomaly flagging |

## Planned (Phase 2)

- Leave management UI (application, approval workflow)
- Holiday calendar configuration
- Hiring / ATS module
- Performance reviews
- Payroll integration
- Email/SMS notifications
- Mobile native app (React Native)
- SSO / SAML authentication

---

## Folder Structure

```
folio-hr/
├── prisma/              # Database schema + seed data
├── public/              # Static assets + file uploads
└── src/
    ├── app/
    │   ├── (auth)/      # Login page (unauthenticated)
    │   ├── (app)/       # Protected app pages
    │   └── api/         # API route handlers
    ├── components/
    │   ├── ui/          # Base UI components (shadcn/ui style)
    │   ├── layout/      # Sidebar, Header
    │   ├── people/      # People module components
    │   ├── onboarding/  # Onboarding components
    │   ├── attendance/  # Attendance components
    │   ├── dashboard/   # Dashboard card components
    │   └── ai/          # AI Copilot widget
    ├── lib/             # Utilities, Prisma client, Auth config
    └── types/           # TypeScript interfaces
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router, TypeScript strict) |
| Styling | Tailwind CSS v3 + shadcn/ui |
| Database | SQLite (dev) / PostgreSQL (prod) via Prisma ORM |
| Auth | Auth.js v5 (NextAuth) — credentials provider |
| Forms | React Hook Form + Zod |
| State | Server Components + TanStack Query |
| Charts | Recharts |
| AI | Anthropic SDK (claude-sonnet-4-5) |
| Package manager | pnpm |

---

## Docker

```bash
# Production build
docker-compose up -d

# Development (PostgreSQL only — run Next.js locally)
docker-compose -f docker-compose.dev.yml up -d
```

---

## Running Tests

```bash
pnpm test              # watch mode
pnpm test:coverage     # with coverage report
```
