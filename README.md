# Lumina Dental

React / Express / tRPC / Drizzle starter, adapted from the Sandbox web-db-user template and ready to deploy on Cloudflare Workers.

## Local development

- `pnpm dev`: development server; honors `PORT` (default 3000).
- `pnpm build` / `pnpm start`: build and serve `dist/index.js` and `dist/public/`.
- `pnpm db:migrate`: apply checked-in migrations. `pnpm db:push`: generate and apply new schema changes.
- `pnpm check` / `pnpm test`: types and application tests.

The Node/Express server keeps using MySQL (`DATABASE_URL`). The Cloudflare Worker entry in `worker/index.ts` serves the same Vite build and stores appointment requests in Cloudflare D1.

## Deploy to Cloudflare Workers (recommended)

The repository contains a ready-to-use `wrangler.jsonc`:

- Static frontend: `dist/public` served as Workers Static Assets with SPA fallback.
- API: `worker/index.ts` handles `/api/health`, `/api/platform/config.js`, and tRPC at `/api/trpc`.
- Database: the `DB` D1 binding is auto-provisioned by Wrangler on first deploy (the appointments table is created on demand).

### Option A: Connect the GitHub repository

1. In the Cloudflare dashboard, open **Workers & Pages → Create → Import a repository** and select this repository.
2. Deploy command: `npx wrangler deploy` (default).
3. Build command: `npm run build` (or leave it to the `build.command` in `wrangler.jsonc` when deploying from the CLI).
4. Save and deploy. The first deploy creates the D1 database automatically.

`wrangler.jsonc` uses the name `dental-clinic`, which matches the repository-derived Worker name. If your existing Cloudflare Worker has a different name, change the `name` field in `wrangler.jsonc` to match it exactly, otherwise Workers Builds will fail with a name mismatch error.

If your existing Cloudflare project was created as a **Pages** project and its deployment is failing, create a new **Worker** from the same repository instead. Pages only serves static files and does not read the Worker + D1 setup in `wrangler.jsonc`. If you really want Pages as a static-only site, set build command `npm run build`, build output directory `dist/public`, and note that appointment submissions will fall back to WhatsApp instead of saving to D1.

### Option B: Deploy from your machine

```sh
corepack enable
pnpm install
pnpm build
pnpm deploy
```

`pnpm deploy` runs Wrangler, which builds the client via `wrangler.jsonc` and deploys the Worker and assets. Log in with `npx wrangler login` first.

After deploying, verify:

- `/` renders the site and local images under `/images/`.
- `/api/health` returns `{"status":"ok"}`.
- `/api/platform/config.js` returns the runtime config script.
- Submitting the booking form succeeds and stores a row in the auto-provisioned D1 `appointments` table.

## Platform notes

`server/_core/publicConfig.ts` exposes only named public runtime values. Private keys stay server-side. On Cloudflare, the Worker replaces the Manus-hosted maps/storage/image config with local images and a keyless Google Maps embed, and exposes an empty `window.__MANUS_CONFIG__` so the OAuth flow stays disabled unless Manus env vars are configured.

Platform configuration is readable and editable through `webdev.config`. Default settings are initial values, not enforced constraints. The agent may modify the files, commands and configuration or follow the flexible guide for another stack.
