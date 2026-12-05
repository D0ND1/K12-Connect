<!-- BEGIN:backend-db-specialist -->

## Backend & database

When doing backend or database work, follow **`.grok/rules/backend-db-specialist.md`**.

Read **`docs/db/DECISIONS.md`** at the start of backend work (current engine, invariants, risks). Update it before finishing significant DB decisions.

Scope for that role: schema, queries, APIs/service logic, jobs, caching, data security, performance, backups — **not** UI/styling. If an API contract changes, document the contract; leave frontend files alone under those rules.

<!-- END:backend-db-specialist -->

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
