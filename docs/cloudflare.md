# Frontend on Cloudflare Workers

The API stays on Render and the database on Atlas.

## Once

1. `cd frontend && npx wrangler login`
2. `npx wrangler kv namespace create tapcheers-pages` and put the id in `wrangler.jsonc` (`NEXT_INC_CACHE_KV`).
3. `npx wrangler d1 create tapcheers-tags` and put the id in `wrangler.jsonc` (`NEXT_TAG_CACHE_D1`).
4. Commit both ids. They aren't secrets.
5. In the dashboard, Workers & Pages > Create > import the GitHub repository:
   - Branch: `main`
   - Worker name: `tapcheers` (same as `name` in `wrangler.jsonc`)
   - Root directory: `frontend`
   - Build command: `npm run cf:build`
   - Deploy command: `npm run cf:deploy`
   - API token: Cloudflare's default token has no D1 permission. Use one with **D1: Edit** added, or filling the tag table fails.
   - Build variables: `BACKEND_URL`, `ADMIN_API_KEY`
6. Runtime variables (Settings > Variables and Secrets): `BACKEND_URL`, `ADMIN_API_KEY`, `ADMIN_USER`, `ADMIN_PASSWORD` and `SITE_URL` (the address that goes on the tags). Add all five with the type Secret: a deploy can remove plain ones.

Don't deploy from a Mac that has a local `frontend/.env`: OpenNext packs that file's values into the Worker.

## Before every deploy

Open the Render URL and wait for an answer. The build reads the client list from it. Every push to `main` starts a build.

## Check before moving any tag

- Each plan's `/t/<code>`: page, page with reviews, straight to Google.
- A shop created after the deploy: its page opens, and opens again with Render asleep.
- Edit, switch off, switch on: the page follows each time.
- `/pradeepadmingill` without a login answers 401.
- Workers > Metrics: no `exceededCpu` (error 1102). If there are some, turn on Workers Paid.
