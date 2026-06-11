# Sigmaleads

A precision lead-generation and outreach platform that scrapes local businesses from OpenStreetMap, scores them by "pain" (no website, no phone, low rating), and automates WhatsApp outreach via an AI sales agent.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm run typecheck` — full typecheck across all packages (zero errors)
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string (provisioned via Replit)
- Optional env: `NVIDIA_API_KEY` — enables AI-generated WhatsApp outreach messages via LLaMA 3.3 70B

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19 + Vite + Tailwind CSS v4 + shadcn/ui + wouter routing + framer-motion
- API: Express 5 + pino logging
- DB: PostgreSQL + Drizzle ORM (tables: leads, blacklist, conversations)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec → React Query hooks + Zod schemas)
- Build: esbuild (ESM bundle)
- WhatsApp: @whiskeysockets/baileys (externalized from bundle)
- AI: NVIDIA NIM API (meta/llama-3.3-70b-instruct) for sales message generation

## Where things live

- `lib/db/src/schema/` — DB schema source of truth (leads.ts, conversations.ts)
- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for API contract)
- `lib/api-client-react/src/generated/` — generated React Query hooks
- `lib/api-zod/src/generated/` — generated Zod validators
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/api-server/src/lib/` — business logic (overpass, enrichment, whatsapp, nvidia, sales-agent)
- `artifacts/sigmaleads/src/pages/` — React pages (dashboard, leads, scrape, bot)
- `artifacts/sigmaleads/src/components/` — layout, lead components, shadcn UI

## Architecture decisions

- **Contract-first API**: OpenAPI spec drives both Zod validators (server-side) and React Query hooks (client-side). Never hand-write API types.
- **Overpass API for scraping**: Uses OpenStreetMap's Overpass API. Working endpoints (in order): `maps.mail.ru`, `overpass.openstreetmap.fr`. The primary `overpass-api.de` returns 504 from server environments. Always send `User-Agent` header.
- **@whiskeysockets/baileys externalized**: Must stay external in esbuild config — it uses native modules and dynamic requires that can't be bundled.
- **Pain score**: Calculated at scrape time by `enrichment.ts`. Score 0-10: no website (+2), no phone (+2), short address (+1), bad rating (+3), industrial keywords (+2). Hot = ≥7, Warm = 4-6.
- **WhatsApp bot is lazy-loaded**: `import("@whiskeysockets/baileys")` at connect time to avoid startup cost.

## Product

- **Dashboard**: Live stats (total leads, hot/warm/no-website counts), recent activity, city distribution
- **Leads**: Full filterable/searchable table with status management (new→contacted→replied→converted→optout) and blacklisting
- **Scrape**: Trigger OpenStreetMap scrapes for any city in the 120+ city lookup table. Deduplicates by name.
- **WhatsApp Bot**: Connect via QR scan, auto-generate first outreach messages with AI (Arjun persona from SigmaKnight Solutions), handle replies with conversation history

## Gotchas

- **Overpass endpoint selection**: `overpass-api.de` gets 406/504 from Node.js server environments (IP-blocked). Use `maps.mail.ru` or `overpass.openstreetmap.fr`. Always include `User-Agent` header in fetch.
- **Baileys externalization**: `build.mjs` must have `"@whiskeysockets/baileys"` in the `external` array, or the server won't start (ERR_MODULE_NOT_FOUND for protobufjs).
- **Scrape rate limiting**: Running 6+ parallel scrapes triggers 429s on Overpass mirrors. Stagger requests or use sequential scraping.
- **Stats race condition**: `/api/stats` uses `Promise.all` with separate DB queries — counts can appear inconsistent during active concurrent scraping. Stabilizes once scraping stops.
- **DB schema push**: Run `pnpm --filter @workspace/db run push` after any schema changes before starting the server.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
