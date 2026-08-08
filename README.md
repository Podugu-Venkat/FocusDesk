# FocusDesk

A polished, task manager built with Next.js. Create boards, organize work into columns, move cards with drag and drop, and keep everything synced through a Prisma-backed API.

## Highlights

- Secure auth with sign up, login, logout, and protected routes
- Boards dashboard for creating, browsing, renaming, and deleting boards
- Columns and cards with full drag-and-drop reordering
- Card details including title, description, due date, and priority
- Search and priority filtering without breaking drag order
- Dark mode with persisted preference
- Demo workspace templates for quickly exploring the app
- Activity logging for board changes

## Tech Stack

- Next.js 14 App Router
- React 18
- Tailwind CSS
- Prisma ORM
- SQLite for local development
- NextAuth credentials provider with JWT sessions
- TanStack Query
- dnd-kit
- React Hook Form + Zod

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy the example env file and fill in the values:

```bash
cp .env.example .env
```

Required values:

- `DATABASE_URL` - local SQLite database path
- `NEXTAUTH_SECRET` - long random secret for session signing
- `NEXTAUTH_URL` - app URL while running locally, usually `http://localhost:3000`

### 3. Prepare the database

```bash
npm run prisma:generate
npm run prisma:migrate
```

If you want sample content, seed the database too:

```bash
npm run seed
```

Demo credentials created by the seed script:

- Email: `demo@kanban.dev`
- Password: `password123`

### 4. Start the app

```bash
npm run dev
```

Open `http://localhost:3000`. New visitors are redirected to the login page, where they can sign up or use the seeded demo account.

## Available Scripts

- `npm run dev` - start the development server
- `npm run build` - build for production
- `npm run start` - run the production build
- `npm run lint` - lint the project
- `npm run prisma:generate` - generate the Prisma client
- `npm run prisma:migrate` - run Prisma migrations in development
- `npm run prisma:studio` - open Prisma Studio
- `npm run seed` - populate the database with demo users and boards

## Project Structure

```text
app/                Routes, layouts, and API handlers
  (auth)/           Login and sign up screens
  dashboard/        Boards overview
  board/[boardId]/  Kanban board view
  api/              REST-style endpoints for auth, boards, columns, and cards
components/         UI, board, kanban, layout, and provider components
hooks/              TanStack Query hooks
lib/                Auth, Prisma, validation, and utilities
server/             Server-only helpers for sessions and access control
prisma/             Prisma schema, seed script, and local SQLite DB
```

## How It Works

- The homepage redirects authenticated users to the dashboard and everyone else to the login page.
- Boards are owned by a single user and protected by server-side access checks.
- Column and card order is persisted through reorder endpoints so the UI stays responsive while data is saved.
- Demo templates can be loaded from the dashboard to instantly create realistic boards with cards, columns, and activity.

## Notes

- This project uses a local SQLite database for development.
- The seeded demo workspace is great for trying drag and drop without creating everything by hand.
- The `ActivityLog` model already records create and move events, so it is easy to expand the UI with a live activity panel later.
