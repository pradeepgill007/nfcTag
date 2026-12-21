# nfcTag: tap-to-review pages — design

**Date:** 2026-12-21 · **Status:** approved 2026-12-21 · **Size:** project

Builds on the monorepo in `2026-12-21-monorepo-setup-design.md`: Next.js 16.5 in `frontend/`, NestJS 12 with Mongoose in `backend/`, MongoDB in Docker locally. The repo has **no test setup by the user's choice**, so the build is verified by `npm run build`, `npm run lint` and by running the app.

## Intent

The user runs a service for 10 local businesses (restaurants, barbers and other shops). Each business has blank NFC tags. When a customer taps a tag, their phone opens a page for that business. The page helps the customer leave a Google review and follow the business on social media, so the business gets more reviews and visibility.

The user manages every client alone, from one admin panel. Shop owners don't log in.

## Goals

- Each client has a permanent tag link, `https://<project>.vercel.app/t/<code>`, written once onto all of that client's tags.
- The customer page opens fast on any phone with no app installed. It must never wait for the sleeping backend.
- The page shows the client's logo, name and thank-you text, then up to 3 ready-made reviews (tap one to copy it), then the client's buttons in order (for example "Review us on Google" or "Follow us on Instagram").
- The admin panel lets the user create clients, edit them and switch them off.

## Non-goals (later, maybe)

- Stats such as taps or clicks, client logins, per-client colors or themes, and translations of the fixed words.
- Pre-filling Google's review form. Google offers no way to do it, so the customer pastes the text.
- Deleting clients. Switching a client off replaces it.
- A public home page, a custom domain, and deployment files.
- **Deploying.** This build stops at local checks. The user deploys later by following the checklist below, picked by the user over doing the deploy within the build.

## Anti-goals

- A tap page that waits on Render's cold start (about a minute).
- Storing anything a customer does. No cookies, analytics or customer data.
- An admin panel or admin API that anyone can use without the password or key.
- Links on tags that can change or break after they're written.

## Constraints

- **Hosting, for now, on free plans:** Vercel Hobby for the frontend, Render free for the backend and Atlas M0 for the data.
  - Render's free backend sleeps after 15 minutes idle and takes about a minute to wake. Its disk is wiped on restart, so nothing can be stored on disk.
  - Vercel Hobby is for non-commercial use only. The user knows this and chose it for now.
- **Tags are blank.** The user writes them with a free app such as NFC Tools, and a link can't change once it's on the tags.
- **The fixed page words are English.** Everything else is whatever the user types into the admin panel.

## Approaches

**How the customer page gets its data**, given the sleeping backend.

1. **Vercel keeps a ready copy of each client's page. Picked by the user.**
   - Next builds the page from the Nest API and stores it on Vercel. A tap gets the stored copy.
   - Saving in the admin panel refreshes that client's copy while the backend is awake.
   - Nest stays the only thing that touches MongoDB.
2. **Next reads MongoDB directly for the page.**
   - The page never touches Render.
   - Two apps access the database, and the client model lives in two places.
3. **Dropped: pinging Render to keep it awake.** It eats nearly all of the 750 free hours a month, Render can still restart the service, and one missed ping means a customer waits a minute.
4. **Dropped: Next.js only, without Nest.** It's cheaper, but it goes against the user's choice of a separate backend.

**Decisions the user made in conversation:**

- **Page text: 3 ready-made reviews, picked by the user over a free text box.** The user accepted the known risk that Google's policy forbids "attempting to influence … the contents of the review" and removes repetitive reviews as spam. Switching to a text box later is a small change.
- **Admin protection: a hidden URL plus the browser's password prompt (HTTP Basic Auth), picked over a hidden URL alone.** Backend admin calls also need a secret key that never reaches the browser.
- **Client ID: a separate 6-character random code, picked over the MongoDB `_id` and over names.** Two businesses can share a name, and the `_id` is tied to the record.

## Design

### Links and codes

- `code` is 6 characters from `[a-z0-9]`. Nest generates it with `crypto.randomInt` when a client is created. A unique index enforces uniqueness, and a duplicate-key error triggers a retry (up to 5 attempts). The code is immutable.
- The tag link is `https://<project>.vercel.app/t/<code>`.
- A `code` that doesn't match `^[a-z0-9]{6}$` gets the not-found page without any backend call.

### Data model (Mongoose, collection `clients`)

| Field          | Type and rules                                                                                                                                                                                                                                                       |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `code`         | string, unique, immutable, generated                                                                                                                                                                                                                                 |
| `name`         | string, required, 1–100 chars                                                                                                                                                                                                                                        |
| `thankYouText` | string, required, 1–300 chars                                                                                                                                                                                                                                        |
| `reviews`      | string[], 0–3 items, each 1–1000 chars                                                                                                                                                                                                                               |
| `buttons`      | `{ label: string 1–40, url: string }[]`, any number of items (only the 1 MB request limit applies; changed by the user from a cap of 8), shown in array order. `url` must parse as a URL with protocol `https:`. This blocks `javascript:` links on the public page. |
| `logo`         | optional `{ data: Buffer, contentType: 'image/png' \| 'image/jpeg' \| 'image/webp' }`, ≤ 600 KB, no SVG                                                                                                                                                              |
| `active`       | boolean, default `true`                                                                                                                                                                                                                                              |
| timestamps     | `createdAt`, `updatedAt`                                                                                                                                                                                                                                             |

**Update 2026-12-21:** the user removed the thank-you text from the admin and the page, so `thankYouText` is gone from the schema and the API. Documents saved before this may still hold the old value; nothing reads it.

**Validation (my call):** validation lives in the Mongoose schema, since Mongoose is already installed and needs no new library. It runs on create and update (`runValidators`), and a validation error becomes HTTP 400 with the field messages. The backend is the trust boundary; the admin forms only add HTML limits (`required`, `maxlength`) for convenience.

### Backend API (Nest)

- **Public:** `GET /clients/:code` returns 200 `{ code, name, thankYouText, reviews, buttons, logo?: { contentType, base64 } }` for an active client, and 404 otherwise.
- **Admin:** every request needs the header `x-admin-key` equal to `ADMIN_API_KEY`, checked with `crypto.timingSafeEqual`. A wrong or missing key gets 401.
  - `GET /admin/clients` returns `[{ code, name, active, updatedAt }]`, including inactive clients.
  - `GET /admin/clients/:code` returns the full client, including inactive ones and the logo.
  - `POST /admin/clients` creates a client from `{ name, thankYouText, reviews, buttons, logo?, active? }` and returns the client with its new `code`.
  - `PATCH /admin/clients/:code` updates any field except `code`. `logo: null` removes the logo.
  - There is no delete endpoint.
- **Logo transport:** logos travel as `{ contentType, base64 }`. The JSON body limit goes up to 1 MB, because Express's default of 100 KB is too small.
- **Boot checks:** `ADMIN_API_KEY` is required at startup, the same way `MONGODB_URI` already is.
- **No CORS.** Only Next's server code calls Nest.

### Customer page (`frontend/src/app/t/[code]/page.tsx`)

- **Data:**
  - A cached server function fetches `GET ${BACKEND_URL}/clients/:code`. It uses `'use cache'`, `cacheTag('client-<code>')` and a long `cacheLife`.
  - `generateStaticParams` returns every active code, from `GET /admin/clients`, so each deploy pre-builds all client pages.
  - If the backend is unreachable at build time, the build fails, and Vercel keeps serving the last good deployment.
  - **What makes taps fast is the stored page, not the `'use cache'` data entry.** On serverless hosts like Vercel, runtime `'use cache'` entries don't persist between requests. Two things do get saved and reused: pages built at deploy time, and pages rendered on a first request (Next docs: `dynamic-routes.md` "With Cache Components"; `use-cache.md` "Runtime caching considerations"). So the page must stay fully static, with no cookies, headers, search params or other request-time data, so that its whole output is stored. After `updateTag`, the admin's redirect re-renders and re-saves the page while the backend is awake.
- **Layout (mobile-first, Tailwind):**
  - Logo, as an inline `data:` URL `<img>`.
  - Name, as the `h1`.
  - Thank-you text.
  - `Zum Kopieren auf eine Bewertung tippen` followed by up to 3 review cards.
  - The buttons, as plain links opening in the same tab.
  - Sections without content are hidden.
- **Copying (a client component):**
  - Use `navigator.clipboard.writeText`. If that's unavailable, fall back to a hidden textarea and `document.execCommand('copy')`.
  - On success, show the toast `Kopiert! Jetzt unten auf einen Button tippen und den Text einfügen.`
  - On failure, show `Kopieren fehlgeschlagen. Text gedrückt halten, um ihn zu kopieren.` Review text stays selectable.
- **Other behavior:**
  - The page sets `robots: noindex, nofollow`, so the review texts don't show up in search.
  - An unknown, inactive or malformed code calls `notFound()`, which shows a plain `app/not-found.tsx` page: `This page doesn't exist.`
  - The scaffold's home page `/` is replaced by the not-found page. There's no public home page yet.

### Admin panel (`frontend/src/app/pradeepadmingill/`)

- **`page.tsx`:** lists the clients. Each row shows the name, code and active state, the tag link with a copy button, an "Open page" link and an "Edit" link.
- **`new/page.tsx`** and **`[code]/page.tsx`:** the create and edit forms:
  - Fields for the name, thank-you text and 3 review textareas.
  - A buttons editor with label and URL rows that can be added, removed and moved up or down.
  - Logo upload and removal.
  - The active toggle.
  - The tag link with a copy button (on edit).
- **Saving:**
  - Forms submit through Server Actions, which call the Nest admin API with `x-admin-key`.
  - On success the action calls `updateTag('client-<code>')` and redirects to `/t/<code>`.
  - That request rebuilds the stored copy while the backend is awake, and the user sees the live result.
- **Validation errors:** a 400 from Nest shows its field messages on the form.
- **Loading:** admin pages read live from Nest, with no cache. A `loading.tsx` says the backend may take up to a minute to wake.
- **Not discoverable:** every admin page sets `robots: noindex`. The path is never linked from public pages and never listed in `robots.txt` or a sitemap.

  **Update 2026-12-21 (final review):** Next publishes the proxy matcher and route list in public build files, so the admin path can be found. The password is the only lock: use a long random one.

### Auth and secrets

- **Password prompt:** `frontend/src/proxy.ts` (Next 16's proxy, formerly middleware) matches `/pradeepadmingill` and `/pradeepadmingill/:path*`.
  - It requires HTTP Basic Auth against `ADMIN_USER` and `ADMIN_PASSWORD`, compared in constant time, and returns 401 with `WWW-Authenticate: Basic`.
  - If those environment variables are missing, it denies every request.
  - Server Action POSTs go to the same paths, so they're covered too.
- **Server-only secrets:** `ADMIN_API_KEY` and `BACKEND_URL` are server-only. The module that calls the backend imports `server-only`, so neither value can reach a client bundle.
- **Environment variables:**
  - `backend/.env`: `MONGODB_URI`, `ADMIN_API_KEY` and `PORT` (optional).
  - `frontend/.env.local`: `BACKEND_URL=http://localhost:3001`, `ADMIN_API_KEY`, `ADMIN_USER` and `ADMIN_PASSWORD`.
  - Each app has a committed `.env.example`.

## Verification (no test suite)

**Update 2026-12-21:** when choosing how to run the build, the user asked to skip tests. The builder verifies with build and lint only. The local checks below move to the user's walkthrough in `docs/deploy-checklist.md`, step 1.

- `npm run build` and `npm run lint` pass.
- **Locally, against the production build** (`npm run build`, then `next start` on the frontend):
  - Create a client in the admin panel, edit it, and check the page shows each change.
  - Switch the client off, check the page shows "not found", then switch it back on.
  - **Stop the backend, then load `/t/<code>`. It must still load at once.** This stands in for Render being asleep.
- **Security checks:** `/pradeepadmingill` without the password gets 401. Backend admin calls with a wrong or missing key get 401. A button URL like `javascript:alert(1)` is rejected with 400.
- **Copying:** tapping a review copies it on a phone, checked with iOS Safari and Android Chrome against the local or deployed site.

## Deploy checklist (a deliverable, `docs/deploy-checklist.md`)

A step-by-step guide for the user. It must cover:

- **GitHub:** push the repo to GitHub.
- **Atlas:** an M0 cluster, a database user with a strong password, and network access. Render's free plan has no fixed outgoing IPs, so network access is `0.0.0.0/0` and the password is what protects the database. The result is the `MONGODB_URI`.
- **Render:** a web service from the repo.
  - Build command: `npm ci --include=dev && npm run build -w backend`.
  - Start command: `npm run start:prod -w backend`.
  - Environment variables: `MONGODB_URI` and `ADMIN_API_KEY`.
  - Node comes from `.nvmrc`.
- **Vercel:** a project from the repo, with the Root Directory set to `frontend`.
  - Environment variables: `BACKEND_URL` (the Render URL), `ADMIN_API_KEY`, `ADMIN_USER` and `ADMIN_PASSWORD`.
  - Deploy the backend first, because the frontend build reads the client list from it.
- **Live check, before writing any tag:**
  - Create a client.
  - Wait more than 15 minutes, so Render falls asleep.
  - Open `/t/<code>` on a phone. It must load at once.
  - Only then write `https://<project>.vercel.app/t/<code>` onto that client's tags with NFC Tools.

## Risks the user accepted

- Ready-made reviews may be removed by Google, and repeated violations can restrict a client's profile.
- Vercel Hobby's terms forbid commercial use.
- The admin path, which contains the user's name, is in the repo. It's protected by the password prompt regardless.
- Render's cold start delays the admin panel and builds, but not customers.
- Logos are inlined in the page HTML, which adds up to ~600 KB per page.

**Update 2026-12-21 (final review):** the logo is inlined twice (in the image and in the page's React data), so a 100 KB logo makes about 270 KB of HTML. Keep logos small.

**Update 2026-12-21:** the user raised the logo limit to 600 KB, so the largest logo now makes about 1.7 MB of HTML.

## Left to the builder

- **Next.js 16.5 caching details**, read from `node_modules/next/dist/docs`:
  - the exact `'use cache'`, `cacheTag`, `cacheLife` and `updateTag` usage
  - how prerendered pages and tags behave together on Vercel
  - how not-found results are cached
- **UI details:** styling, the review card design, the toast, and button styles.
- **Smaller backend details:** the shape of the validation-error-to-400 mapping, whether to keep the scaffold's `GET /` "Hello World!" endpoint, and whether to check image magic bytes as well as `contentType`.
