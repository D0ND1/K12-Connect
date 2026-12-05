# Deploy K12-Connect

The public site is **GitHub Pages**: the Roland school-health map and the capital desk, with the Boston ledgers baked in at build time. Pages serves files only, so `npm run build:pages` writes the same JSON the app reads from `/api/buildings`, `/api/desk`, `/api/fuse`, and `/api/briefs`.

```bash
npm ci
npm run build:pages    # writes ./site
```

Pushing `cursor/roland-map-9651` or `main` runs `.github/workflows/pages.yml`, which publishes `./site` to the `gh-pages` branch. The site is `https://d0nd1.github.io/K12-Connect/`.

# API host on Vercel

## Why this shape

Vercel functions have a **read-only** project filesystem and writable **`/tmp`**.  
K12-Connect ships Boston `schools.sqlite` in the function bundle, builds a **warehouse seed** at deploy time, then copies it into `/tmp` per instance. Reads stay fast; rebuilds (token-gated) only refresh that instance’s `/tmp` copy.

## One-time setup

1. Import the GitHub repo into [Vercel](https://vercel.com/new) (or `npx vercel`).
2. Set **Node.js 22.x** (Project → Settings → General).
3. Environment variables:
   - `REBUILD_TOKEN` — strong secret (required for `POST /api/rebuild`; default-deny when unset)
   - Optional: `REBUILD_COOLDOWN_MS` (default `60000`)
4. Deploy. Build command is already `npm run build:vercel` via `vercel.json`.

## What you get

| Surface | URL |
| --- | --- |
| Roland UX | `/` → `/prototype/` |
| District desk | `/desk` |
| Health | `/api/health` (`runtime: "vercel"`) |
| Lineage | `/api/lineage` |
| Glossary | `/api/glossary` |
| Explain (plain) | `/api/explain?buildingId=BPS-097&audience=plain` |

## Local parity

```bash
npm ci
npm run build:vercel   # seed warehouse + next build
npm run start          # needs REBUILD_TOKEN in env for rebuild POSTs
```

## Notes

- Do **not** expect warehouse rebuilds to persist across all serverless instances — rematerialize is for ops / seed refresh; ship a new deploy to refresh everyone’s seed.
- Source DB is public Boston school data bundled in-repo (`data/schools/schools.sqlite`).
- Function `maxDuration` is 60s for API routes so cold-start seed copy + ensureWarehouse can finish.
