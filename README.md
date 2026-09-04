# FocusDesk

A full-stack collaborative task manager built with Next.js. Create boards, organize work into columns, manage cards with drag-and-drop, collaborate with other users, and process board events asynchronously using Kafka, Redis, and background workers.

## Highlights

* Secure authentication with sign up, login, logout, and protected routes
* Boards dashboard for creating, browsing, renaming, and deleting boards
* Collaborative boards with owner and collaborator access control
* Columns and cards with drag-and-drop reordering
* Card details including title, description, due date, priority, and assignee
* Comments and activity logging
* Search and priority filtering without breaking drag-and-drop behavior
* Client-side server-state caching with TanStack Query
* Server-side board snapshot caching with Redis
* Redis-based API rate limiting for mutation-heavy endpoints
* Event-driven processing with Kafka / Redpanda
* Background worker for audit logging, notifications, and analytics
* Fractional indexing for efficient card positioning
* Dark mode with persisted preference
* Demo workspace templates for quickly exploring the application
* Graceful fallback when Redis or Kafka is unavailable

## Tech Stack

* **Frontend:** Next.js 14 App Router, React 18, Tailwind CSS
* **Server:** Next.js API Routes
* **Database:** Prisma ORM with SQLite for local development
* **Authentication:** NextAuth Credentials Provider + JWT Sessions
* **Client State / Server Cache:** TanStack Query
* **Drag & Drop:** dnd-kit
* **Validation:** React Hook Form + Zod
* **Caching & Rate Limiting:** Redis
* **Event Streaming:** Apache Kafka / Redpanda
* **Background Processing:** KafkaJS + Node.js Worker
* **Infrastructure:** Docker Compose

---

## High-Level Design (HLD)

FocusDesk uses a layered architecture combining traditional request-response APIs with asynchronous event-driven processing.

```text
                         ┌──────────────────────┐
                         │        USER          │
                         │    Browser / React   │
                         └──────────┬───────────┘
                                    │
                                    ▼
                         ┌──────────────────────┐
                         │   TanStack Query     │
                         │   Client-side Cache  │
                         └──────────┬───────────┘
                                    │
                              Cache Miss
                                    │
                                    ▼
                         ┌──────────────────────┐
                         │      Next.js API     │
                         │                      │
                         │ Auth / Validation    │
                         │ Authorization        │
                         │ Business Logic      │
                         └──────┬───────┬───────┘
                                │       │
                    ┌───────────┘       └──────────────┐
                    ▼                                  ▼
             ┌─────────────┐                    ┌─────────────┐
             │    Redis    │                    │  Primary DB │
             │             │                    │             │
             │ Cache       │                    │ Prisma      │
             │ Rate Limit  │                    │ Source of   │
             │ Analytics   │                    │ Truth       │
             └─────────────┘                    └─────────────┘
                                                       
                                │
                                │ Publish Event
                                ▼
                         ┌──────────────────────┐
                         │ Kafka / Redpanda     │
                         │   board-events       │
                         └──────────┬───────────┘
                                    │
                                    ▼
                         ┌──────────────────────┐
                         │ Background Worker    │
                         └──────────┬───────────┘
                                    │
                    ┌───────────────┼────────────────┐
                    ▼               ▼                ▼
             ┌────────────┐  ┌──────────────┐  ┌─────────────┐
             │ Audit Log  │  │ Notification │  │ Analytics   │
             │ Processing │  │ Processing   │  │ Processing  │
             └─────┬──────┘  └──────────────┘  └──────┬──────┘
                   │                                  │
                   ▼                                  ▼
             ActivityLog DB                         Redis
```

### Request Path

For reads, FocusDesk uses multiple caching layers:

```text
User
  ↓
TanStack Query
  │
  ├── Cache HIT → Return data immediately
  │
  └── Cache MISS
          ↓
      Next.js API
          ↓
        Redis
          │
          ├── Cache HIT → Return cached board
          │
          └── Cache MISS
                  ↓
                Prisma
                  ↓
              Database
                  ↓
             Store in Redis
                  ↓
              API Response
                  ↓
            TanStack Query
                  ↓
                UI
```

This provides caching at two different levels:

* **TanStack Query:** client-side cache that reduces unnecessary API requests
* **Redis:** server-side shared cache that reduces database queries
* **Database:** source of truth

---

## Event-Driven Architecture

Mutations can generate domain events such as:

```text
CARD_CREATED
CARD_MOVED
CARD_UPDATED
CARD_DELETED
COLUMN_CREATED
COLUMN_MOVED
COMMENT_ADDED
COLLABORATOR_ADDED
```

Example:

```text
User moves card
      ↓
Next.js API
      ↓
Update Database
      ↓
Invalidate Redis cache
      ↓
Publish CARD_MOVED
      ↓
Kafka / Redpanda
      ↓
Background Worker
      │
      ├── Audit Log
      ├── Notification Processing
      └── Analytics / Redis
```

The API does not need to synchronously perform every downstream operation.

### Kafka Partitioning

Events are published using `boardId` as the Kafka message key:

```text
key = boardId
```

This causes events for the same board to be routed to the same partition, preserving ordering for that board within the partition while allowing different boards to be processed in parallel.

```text
Board A ──► Partition 0
             │
             ├── CARD_CREATED
             ├── CARD_MOVED
             └── COMMENT_ADDED

Board B ──► Partition 1
             │
             ├── CARD_MOVED
             └── CARD_UPDATED
```

Redpanda Console can be used to inspect topics, partitions, offsets, and consumer groups.

---

## Redis Caching

FocusDesk uses Redis for server-side caching.

### Board Snapshot Cache

Board snapshots use keys such as:

```text
board:<boardId>:snapshot
```

The cache follows the **cache-aside pattern**:

```text
API
 ↓
Redis GET
 │
 ├── HIT → Return cached data
 │
 └── MISS
       ↓
     Database
       ↓
   Redis SET
       ↓
   Return data
```

Cached board snapshots have a TTL and are invalidated after relevant mutations.

For example:

```text
Card moved
    ↓
Database updated
    ↓
DEL board:123:snapshot
```

The next board request retrieves fresh data from the database and repopulates the cache.

---

## Redis Rate Limiting

Redis is also used to protect mutation endpoints from excessive requests.

For example:

```text
ratelimit:reorder:<userId>
```

The application increments a Redis counter for each request and rejects requests after the configured limit.

Example:

```text
60 reorder requests / minute

Request 1  → Allowed
Request 2  → Allowed
...
Request 60 → Allowed
Request 61 → HTTP 429
```

The current implementation uses a **fixed-window counter with Redis `INCR` + TTL**, rather than a true sliding-window algorithm.

Rate limiting is particularly useful for operations such as drag-and-drop reordering, where repeated client requests can otherwise generate unnecessary load.

---

## Fractional Indexing for Reordering

Traditional ordering might use:

```text
1
2
3
4
5
```

Moving an item from position 5 to position 1 could require updating many rows.

FocusDesk instead uses fractional positions:

```text
1000
2000
3000
4000
```

To insert a card between positions `1000` and `2000`:

```text
(1000 + 2000) / 2 = 1500
```

Result:

```text
1000
1500  ← moved card
2000
3000
```

This allows a reorder to be represented by changing only the moved item's position in the ideal case, avoiding O(N) renumbering.

This implementation is **fractional indexing / LexoRank-inspired positioning**, rather than the full string-based LexoRank algorithm.

---

## Background Worker

FocusDesk includes a separate Kafka consumer process:

```bash
npm run worker
```

The worker consumes events from:

```text
board-events
```

and processes them asynchronously.

### Audit Processing

```text
Kafka Event
    ↓
Worker
    ↓
ActivityLog
    ↓
Database
```

### Notification Processing

The notification handler identifies events that may require notifications, such as:

```text
CARD_CREATED
COMMENT_ADDED
COLLABORATOR_ADDED
```

The current implementation logs these notification actions and provides a foundation for integrating actual email, in-app, or webhook delivery.

### Analytics Processing

The analytics handler:

1. Receives a board event
2. Invalidates the board snapshot cache
3. Reads board data
4. Calculates board metrics
5. Stores analytics in Redis

Example:

```text
Board 123

Total Cards: 20
Total Columns: 4

HIGH:   5
MEDIUM: 10
LOW:     5
```

---

## Authentication & Authorization

Authentication is handled using NextAuth with JWT sessions.

Protected API requests follow:

```text
Request
   ↓
Check Session
   ↓
Identify User
   ↓
Check Board Access
   ↓
Check Owner Permissions
   ↓
Perform Operation
```

Boards have an owner and can have collaborators.

Server-side access checks ensure that authorization cannot be bypassed by manipulating frontend requests.

---

## Example: Card Reordering Workflow

Suppose a user moves:

```text
Card A
Todo → In Progress
```

The complete workflow is:

```text
1. User drags Card A
          ↓
2. React updates local UI
          ↓
3. Drag ends
          ↓
4. POST /api/cards/reorder
          ↓
5. Authenticate user
          ↓
6. Check Redis rate limit
          ↓
7. Validate request with Zod
          ↓
8. Verify board access
          ↓
9. Update card using Prisma transaction
          ↓
10. Invalidate board snapshot in Redis
          ↓
11. Publish CARD_MOVED to Kafka
          ↓
12. Return API response
```

Then asynchronously:

```text
Kafka
  ↓
Background Worker
  │
  ├── Activity Log
  │
  ├── Notification Processing
  │
  └── Analytics
         ↓
       Redis
```

This separates the **critical synchronous path** from downstream asynchronous processing.

---

## Running with Docker Compose

### 1. Start infrastructure

```bash
npm run docker:up
```

This starts:

```text
Redpanda Kafka Broker → localhost:9092
Redpanda Console      → localhost:8080
Redis                 → localhost:6379
PostgreSQL            → localhost:5432
```

### 2. Start the background worker

```bash
npm run worker
```

### 3. Start the Next.js application

```bash
npm run dev
```

### 4. Stop infrastructure

```bash
npm run docker:down
```

---

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy the example environment file:

```bash
cp .env.example .env
```

Configure:

```text
DATABASE_URL
NEXTAUTH_SECRET
NEXTAUTH_URL
REDIS_URL
KAFKA_BROKERS
KAFKA_CLIENT_ID
```

For local development, the default service locations are:

```text
Redis:
redis://localhost:6379

Kafka:
localhost:9092
```

### 3. Prepare the database

```bash
npm run prisma:generate
npm run prisma:migrate
```

Optionally seed the database:

```bash
npm run seed
```

The seed script creates a demo workspace.

### 4. Start the application

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

---

## Available Scripts

```text
npm run dev
    Start the Next.js development server

npm run worker
    Start the Kafka background consumer

npm run docker:up
    Start Redpanda, Redis, and PostgreSQL

npm run docker:down
    Stop Docker services

npm run build
    Build the application

npm run start
    Start the production build

npm run lint
    Run ESLint

npm run prisma:generate
    Generate Prisma Client

npm run prisma:migrate
    Run Prisma migrations

npm run prisma:studio
    Open Prisma Studio

npm run seed
    Populate the database with demo data
```

---

## Project Structure

```text
app/
├── (auth)/              Login and signup screens
├── dashboard/           Boards overview
├── board/[boardId]/     Kanban board view
└── api/                 REST-style API routes

components/
    UI, board, Kanban, layout, and provider components

hooks/
    TanStack Query hooks

lib/
    Authentication, Kafka, Redis, validation,
    fractional indexing, and utility functions

server/
    Server-side access control and business helpers

prisma/
    Prisma schema, migrations, seed script,
    and local database configuration

worker/
    Kafka event consumer and asynchronous processing
```

---

## How It Works

### Authentication

```text
User
 ↓
NextAuth
 ↓
JWT Session
 ↓
Protected Application
```
## Screenshots

### Login_Page

![FocusDesk Login Page](./public/screenshots/login_page.png)

### Dashboard

![FocusDesk Dashboard](./public/screenshots/dashboard_page.png)

### Project Board

![Project Board](./public/screenshots/project_board.png)

### Reading a Board

```text
React
 ↓
TanStack Query
 ↓
Next.js API
 ↓
Redis
 ↓
Database on cache miss
```
### Tasks

![Cards/Tasks](./public/screenshots/tasks.png)

### About Tasks

![About Task](./public/screenshots/about_task.png)

### Add

![Add collaborators](./public/screenshots/add.png)

### Mutating a Board

```text
React
 ↓
Next.js API
 ↓
Authentication
 ↓
Rate Limiting
 ↓
Validation
 ↓
Authorization
 ↓
Database
 ↓
Redis Invalidation
 ↓
Kafka Event
```

### Asynchronous Processing

```text
Kafka
 ↓
Background Worker
 ├── Audit Logs
 ├── Notifications
 └── Analytics
```

---

## Architecture Principles

FocusDesk demonstrates several common distributed-system patterns:

* **Client-side caching** with TanStack Query
* **Server-side cache-aside caching** with Redis
* **Rate limiting** using Redis counters
* **Event-driven architecture** using Kafka
* **Asynchronous background processing**
* **Partition-key-based event ordering**
* **Fractional indexing for efficient ordering**
* **Database transactions for consistent mutations**
* **Server-side authorization**
* **Graceful degradation when optional infrastructure is unavailable**

The primary database remains the **source of truth**, while Redis and Kafka provide performance, scalability, and asynchronous processing capabilities.
