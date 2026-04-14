# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Smart Finance AI Dashboard

### Overview
India-focused personal finance management SaaS application with AI insights.

### Pages
- `/` or `/login` — Mock auth (demo@finance.ai / demo123)
- `/dashboard` — KPI cards, bar/line charts, AI workflow stepper, insights panel
- `/transactions` — Sortable/filterable table with add/edit/delete
- `/categories` — Color-coded category grid with analytics
- `/chatbot` — AI chatbot using rule-based financial responses
- `/upi-simulator` — Simulate UPI/bank transactions from GooglePay/PhonePe/Paytm style UI

### API Endpoints
- `GET/POST /api/transactions` — List and create transactions
- `GET/PUT/DELETE /api/transactions/:id` — Get, update, delete
- `GET/POST /api/categories` — List and create categories
- `DELETE /api/categories/:id` — Delete category
- `GET /api/insights/summary?period=` — Financial KPI summary
- `GET /api/insights/chart-data?period=` — Income vs expense bar/line data
- `GET /api/insights/category-breakdown?period=` — Category pie data
- `GET /api/insights/ai-insights` — Smart AI-style insights
- `POST /api/chatbot/message` — Rule-based financial chatbot

### DB Schema
- `categories` — name, color, icon, type (income/expense/both)
- `transactions` — title, amount, type, category, date, payment_method, notes, created_at

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
