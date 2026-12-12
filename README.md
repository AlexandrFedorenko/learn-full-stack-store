<div align="center">

# Hearth

**A fullstack e-commerce platform: Next.js storefront, NestJS API, real-time inventory, background jobs and AI-powered search**

![Next.js](https://img.shields.io/badge/Next.js_15-000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232a?logo=react&logoColor=61dafb)
![NestJS](https://img.shields.io/badge/NestJS_11-e0234e?logo=nestjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL_17_+_pgvector-4169e1?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma_7-2d3748?logo=prisma&logoColor=white)
![Redis](https://img.shields.io/badge/Redis_·_BullMQ-dc382d?logo=redis&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-010101?logo=socketdotio&logoColor=white)
![Stripe](https://img.shields.io/badge/Stripe-635bff?logo=stripe&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ed?logo=docker&logoColor=white)

<img src="docs/screenshots/home.png" alt="Storefront home page" width="100%" />

</div>

---

## Contents

- [Overview](#overview)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Engineering highlights](#engineering-highlights)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Testing & CI](#testing--ci)
- [API documentation](#api-documentation)

## Overview

Hearth is a furniture store built as a **production-style monorepo**. Beyond a standard catalog, cart and checkout, it covers the problems real stores run into:

- **No overselling.** Stock is reserved atomically at checkout and released automatically if the order isn't paid.
- **Live data.** Stock levels, order status and admin sales stream to the browser over WebSockets.
- **Async work stays off the request path.** Emails, abandoned-cart reminders, embeddings and AI summaries run in BullMQ workers.
- **Search by meaning.** "a chair for the kitchen" or «стул для кухни» find the right products through vector embeddings, with keyword search as the fallback.
- **Own authentication.** No third-party auth: hashed passwords, rotating refresh tokens, session management.
- **Swappable AI.** The same features run on a local LLM (Ollama) or a cloud one (OpenRouter) by changing configuration only.

## Screenshots

| Multilingual semantic search | AI shopping assistant (RAG, streaming) |
| --- | --- |
| ![Semantic search](docs/screenshots/semantic-search.png) | ![AI assistant](docs/screenshots/ai-assistant.png) |

<details>
<summary><b>Admin analytics dashboard</b> (live sales feed, revenue chart, low stock)</summary>

![Admin dashboard](docs/screenshots/admin-dashboard.png)

</details>

## Tech stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Next.js 15 (App Router, React Server Components, Server Actions, middleware), React 19 (`useActionState`), Tailwind CSS, shadcn/ui (Radix), Recharts, Phosphor Icons, `next/font` (Fraunces + Plus Jakarta Sans), dark mode |
| **Backend** | NestJS 11 (modules, guards, interceptors, exception filters, gateways), Swagger / OpenAPI, `@nestjs/throttler`, `@nestjs/terminus`, Helmet |
| **Data** | PostgreSQL 17, **pgvector**, Prisma 7 (driver adapter `@prisma/adapter-pg`, migrations, raw SQL for analytics) |
| **Async & real-time** | Redis, **BullMQ** (delayed jobs, deduplication, job schedulers), **Socket.IO** with the Redis adapter |
| **Validation** | **zod** schemas shared by the web app, the API (`nestjs-zod`) and the generated Swagger docs |
| **Auth** | argon2, JWT (`@nestjs/jwt`, `jose` on the edge), httpOnly cookies, refresh-token rotation |
| **Payments** | Stripe Embedded Checkout + webhooks; a mock provider for local demos |
| **AI** | Ollama / OpenRouter (OpenAI-compatible), embeddings (`bge-m3`), RAG, Server-Sent Events streaming |
| **Email** | Nodemailer + Mailpit (local SMTP inbox) |
| **Tooling** | pnpm workspaces, Turborepo, TypeScript (strict), ESLint 9, Jest + Supertest, Docker / docker compose, GitHub Actions |

## Architecture

```mermaid
flowchart LR
    B[Browser] -- "HTML / RSC / Server Actions" --> W
    B -- "/api/* (rewrite, same origin)" --> W
    B <-. "Socket.IO (short-lived ws token)" .-> A

    subgraph W[apps/web · Next.js 15]
      MW[middleware: JWT check + silent refresh]
      RSC[Server Components & Actions]
    end

    W -- "REST + forwarded cookies" --> A

    subgraph A[apps/api · NestJS 11]
      C[Controllers + zod DTOs]
      S[Services]
      G[Realtime gateway]
      Q[BullMQ processors]
    end

    A --> PG[(PostgreSQL + pgvector)]
    A --> R[(Redis: cache · queues · ws adapter)]
    Q --> M[Mailpit / SMTP]
    A --> AI[Ollama or OpenRouter]
    A <--> ST[Stripe]
```

- **Single origin for the browser.** `/api/*` and `/uploads/*` are rewritten from Next.js to NestJS, so auth cookies are first-party and HTTP calls need no CORS.
- **Server Components call the API directly** through a `server-only` client that forwards the user's cookies ([`apps/web/lib/api/server.ts`](apps/web/lib/api/server.ts)). Mutations go through Server Actions ([`apps/web/utils/actions.ts`](apps/web/utils/actions.ts)).
- **One source of truth for contracts.** [`packages/shared`](packages/shared/src) exports zod schemas, DTO types and WebSocket event names. The UI, the API and Swagger use the same definitions.
- **Stateless API.** Sessions live in Postgres, cache and queues in Redis, and Socket.IO fans out through the Redis adapter, so the API can run as several instances.

## Engineering highlights

### Authentication without third parties

[`apps/api/src/auth`](apps/api/src/auth)

- Passwords are hashed with **argon2**. Login against an unknown email still verifies a dummy hash, so response timing doesn't reveal which accounts exist.
- A **15-minute JWT access token** plus an **opaque refresh token**, both in `httpOnly` cookies. Only the refresh token's SHA-256 hash is stored.
- **Rotation with reuse detection.** Every refresh issues a new token. Presenting an already-used token revokes the whole session family, which shuts out a stolen token.
- Next.js middleware checks the access token on the edge (`jose`) and refreshes it **silently** before the page renders. Admin routes are gated by role.
- WebSockets authenticate with a separate **2-minute token** (`typ: "ws"`), which the HTTP guard rejects. Cookies never become readable by JavaScript.
- An **active sessions** page lists each device and lets the user revoke it. Login and registration are rate-limited.

### Inventory reservation and checkout

[`apps/api/src/orders/orders.service.ts`](apps/api/src/orders/orders.service.ts)

- Checkout reserves stock inside a transaction with a conditional update, `UPDATE … SET stock = stock - qty WHERE stock >= qty`. Two buyers racing for the last item can't both win, and an **e2e test** checks exactly that: one 201, one 409.
- A **delayed BullMQ job** expires unpaid orders and returns their stock. The checkout page shows the countdown, and stock changes are pushed to every open tab.
- Order lines **snapshot** name, price and image, so later catalog edits don't rewrite history.
- Totals come from one pure, unit-tested function ([`pricing.ts`](apps/api/src/cart/pricing.ts)) shared by the cart and the order.

### Payments

[`apps/api/src/payments`](apps/api/src/payments)

- A **provider abstraction** with two implementations: Stripe Embedded Checkout, and a mock provider for demos.
- Stripe webhooks are **signature-verified** against the raw body and **idempotent**: processed event IDs are recorded, and the switch from `PENDING` to `PAID` is a conditional update that is safe to run twice.

### Background jobs

[`apps/api/src/jobs`](apps/api/src/jobs), [`mail`](apps/api/src/mail), [`ai/ai.processor.ts`](apps/api/src/ai/ai.processor.ts)

| Queue | Jobs |
| --- | --- |
| `orders` | expire unpaid reservations (delayed, one job per order) |
| `mail` | welcome, order confirmation, order shipped, abandoned-cart reminder (retries with backoff) |
| `maintenance` | abandoned-cart scan every 15 minutes (`upsertJobScheduler`) |
| `ai` | re-embed a product after an edit; regenerate the review summary (debounced with deduplication) |

### Real-time

[`apps/api/src/realtime`](apps/api/src/realtime)

- A Socket.IO gateway with rooms per user, per product and for admins.
- Live **stock badges** on every product card, a "**N people viewing**" counter, **order status** pushes, and a **live sales feed** on the admin dashboard.

### Analytics

[`apps/api/src/analytics`](apps/api/src/analytics)

- Revenue per day (`generate_series` fills empty days), average order value, items sold, new customers, checkout conversion, top products, low stock and orders by status.
- Aggregates are written in SQL, **cached in Redis** for 5 minutes, and invalidated on every sale or status change.

### AI features

[`apps/api/src/ai`](apps/api/src/ai)

- **Provider-agnostic.** `ChatProvider` and `EmbeddingProvider` interfaces have Ollama and OpenRouter implementations. Chat and embeddings are configured separately, for example a local embedding model with a cloud chat model.
- **Semantic search.** Product embeddings live in a pgvector column, and queries are ranked by cosine distance with an absolute and a relative cutoff, so nonsense queries return nothing instead of random items. With the multilingual `bge-m3` model, Russian queries work against an English catalog. When the AI provider is down, search falls back to keyword matching.
- **"You may also like"** uses nearest neighbours in the same vector space.
- **Review summaries.** The LLM returns JSON (summary, pros, cons) that is validated with zod before it is stored.
- **Shopping assistant.** A RAG pipeline that embeds the question, retrieves products, grounds the prompt in catalog data, and **streams the answer over SSE**. The assistant may only recommend products that exist, and the UI renders them as product cards.
- **Admin AI page.** Provider health, indexing progress and a one-click reindex.

### Quality and security

- A global `JwtAuthGuard` + `RolesGuard` with an `@Public()` opt-out: secure by default.
- zod validation on every input; Prisma errors mapped to proper HTTP codes; Helmet; rate limiting; a 2 MB upload limit with type checks.
- Environment variables are validated with zod at startup, so misconfiguration fails fast.
- A health endpoint covering Postgres and Redis (`/api/health`).

## Project structure

```
.
├── apps
│   ├── api                     NestJS API
│   │   ├── prisma              schema, migrations, seed (20 products, 160+ orders, reviews)
│   │   ├── src
│   │   │   ├── auth            JWT + refresh rotation, sessions, guards
│   │   │   ├── products        catalog, semantic search, admin CRUD
│   │   │   ├── cart · orders   reservations, checkout, order lifecycle
│   │   │   ├── payments        Stripe / mock providers, webhooks
│   │   │   ├── realtime        Socket.IO gateway + Redis adapter
│   │   │   ├── jobs · mail     BullMQ queues and processors
│   │   │   ├── analytics       SQL aggregates + Redis cache
│   │   │   ├── ai              providers, RAG assistant, summaries, reindex
│   │   │   └── common · config guards, decorators, filters, env validation
│   │   └── test                e2e tests (Supertest)
│   └── web                     Next.js storefront and admin
│       ├── app                 routes (storefront, checkout, account, admin)
│       ├── components          UI, realtime hooks, assistant, charts
│       ├── lib                 server API client, session, data loaders
│       ├── utils/actions.ts    Server Actions
│       └── middleware.ts       auth gate + silent token refresh
├── packages/shared             zod schemas, DTO types, WebSocket events
├── docker-compose.yml          Postgres + pgvector, Redis, Mailpit (+ full stack profile)
└── .github/workflows/ci.yml    typecheck, unit tests, migrations, e2e, build
```

## Getting started

**Requirements:** Node.js 22+, pnpm, Docker. [Ollama](https://ollama.com) is optional and enables the AI features locally.

```bash
pnpm install
pnpm infra:up                                    # Postgres+pgvector :5433, Redis :6380, Mailpit :8025
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local     # JWT_ACCESS_SECRET must match the API
pnpm db:migrate && pnpm db:seed

# optional: AI
ollama pull bge-m3 && ollama pull gemma4:e4b-mlx  # any chat model works, see AI_CHAT_MODEL
pnpm ai:reindex                                   # embeddings + review summaries

pnpm dev                                          # web :3000 · api :4000
```

| URL | |
| --- | --- |
| http://localhost:3000 | Storefront |
| http://localhost:3000/admin | Admin dashboard |
| http://localhost:4000/api/docs | Swagger UI |
| http://localhost:8025 | Mailpit inbox |

Seeded accounts: `admin@store.local / Admin12345` and `demo@store.local / Demo12345`.

To run the whole stack in containers:

```bash
docker compose --profile full up --build
```

## Configuration

All variables are validated at startup ([`apps/api/src/config/env.ts`](apps/api/src/config/env.ts)). The most relevant ones:

| Variable | Purpose |
| --- | --- |
| `PAYMENT_PROVIDER` | `mock` or `stripe` |
| `ORDER_RESERVATION_MINUTES` | how long stock is held at checkout (default 30) |
| `AI_PROVIDER` / `AI_CHAT_MODEL` | `ollama`, `openrouter` or `none`, plus the chat model |
| `AI_EMBED_PROVIDER` / `AI_EMBED_MODEL` | embedding provider and model (default `bge-m3`) |
| `AI_SEARCH_MAX_DISTANCE` / `AI_SEARCH_WINDOW` | semantic-search cutoffs; tune them per embedding model |
| `OPENROUTER_API_KEY` | required for OpenRouter |

**Switching to cloud AI:**

```env
AI_PROVIDER=openrouter
AI_CHAT_MODEL=openai/gpt-4o-mini
AI_EMBED_PROVIDER=openrouter
AI_EMBED_MODEL=openai/text-embedding-3-small
OPENROUTER_API_KEY=sk-or-...
```

After changing the embedding model, run `pnpm ai:reindex` or use **Admin → AI settings**. Embeddings are stored per model, so switching back and forth is safe.

**Stripe:** set `PAYMENT_PROVIDER=stripe`, `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` in the API and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` in the web app, then forward webhooks:

```bash
stripe listen --forward-to localhost:4000/api/payments/stripe/webhook
```

## Testing & CI

```bash
pnpm typecheck                        # all packages
pnpm --filter @store/api test         # unit: pricing, token rotation & reuse detection
pnpm --filter @store/api test:e2e     # e2e on a real Postgres + Redis
```

The e2e suite ([`checkout.e2e-spec.ts`](apps/api/test/checkout.e2e-spec.ts)) covers authentication, validation, reserve-then-pay, **concurrent purchase of the last item**, and stock being returned when a reservation expires.

GitHub Actions ([`ci.yml`](.github/workflows/ci.yml)) starts pgvector and Redis service containers, then runs the typecheck, unit tests, migrations, e2e tests and the production build of the web app.

## API documentation

Interactive OpenAPI docs are generated from the zod DTOs and served at **`/api/docs`**. Main resource groups: `auth`, `users`, `products`, `favorites`, `reviews`, `cart`, `orders`, `admin/orders`, `payments`, `analytics`, `ai` and `health`.
