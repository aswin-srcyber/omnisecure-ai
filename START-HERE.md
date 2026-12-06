# Omnisecure AI — complete source

## Run locally

1. Install Bun, then run `bun install`.
2. Copy `.env.example` to `.env` and fill in your own Lovable Auth and Lovable Cloud project values. No secret values are included in this archive.
3. Apply the SQL in `drizzle/migrations/` to your database in order.
4. Run `bun run dev`.

## Main folders

- `src/routes/` — pages and application routing
- `src/components/` — interface components
- `src/hooks/` — data and preference hooks
- `src/integrations/` — authentication and Cloud connections
- `src/lib/` — AI functions, text extraction, and utilities
- `drizzle/` — database schema and migrations
- `public/` — favicon, logo, and public files

The project uses TanStack Start, React, TypeScript, Tailwind CSS, Lovable Auth, Lovable Cloud, and Lovable AI Gateway. Keep the Lovable platform integrations to run authentication, database, storage, and AI features.
