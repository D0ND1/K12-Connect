# Deploy K12-Connect

## Public site = GitHub Pages only

Anyone can open **https://d0nd1.github.io/K12-Connect/** — Roland map first, then school health, then desk.

**Do not publish this product on Vercel.** The public build is static Pages. Live SQLite APIs are for local / optional private tooling only.

Pages cannot run SQLite, so `npm run build:pages` bakes `buildings` / `desk` / `fuse` JSON and ships Roland’s static prototype to the `gh-pages` branch. Push to `main` runs `.github/workflows/pages.yml`.

```bash
npm run build:pages
# Actions publishes site/ → gh-pages on every main push
```

| Surface | URL |
| --- | --- |
| Map (landing) | https://d0nd1.github.io/K12-Connect/ |
| School health | `school.html?school=BPS-031` |
| Capital desk | `desk/` |

---

## Local Next.js (optional, not the public site)

For API-backed local work (`/api/buildings`, fuse, rebuild):

```bash
npm ci
npm run dev   # http://127.0.0.1:3847
```

Vercel config files in-repo are leftovers for serverless experiments — **not** how we ship the Roland site. Prefer Pages for anything parents or the public should open.
