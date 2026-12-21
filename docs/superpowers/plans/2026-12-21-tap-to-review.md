# Tap-to-Review Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tap pages at `/t/<code>` that load instantly from Vercel's stored copy, an admin panel at `/pradeepadmingill` behind the browser's password prompt, and the Nest API behind both.

**Architecture:** Nest is the only thing that touches MongoDB. It serves one public read, plus admin create, read and update routes guarded by an `x-admin-key` header. Next renders `/t/[code]` as a fully static page (`ensureStatic = 'navigation'`) from a `'use cache'` read tagged `client-<code>`. Admin saves are Server Actions that call Nest, then `updateTag` and redirect to the page. That way the page is re-rendered and stored while the backend is awake.

**Tech Stack:** Next.js 16.5 (App Router, Cache Components, Tailwind 4) · NestJS 12 (ESM) · Mongoose 9 · MongoDB 9 in Docker.

**Spec:** `docs/superpowers/specs/2026-12-21-tap-to-review-design.md` (approved 2026-12-21)

## Global Constraints

- **No tests of any kind (the user's instruction).** Don't add test files, test packages or throwaway check scripts. Verify each task only with its build and lint commands. Reviewers read the code against the spec.
- **No git commits, branches or worktrees (the user's instruction).** The repo has no commits. Work in the main working tree, and review a task by its list of changed files, not a commit range.
- **The frontend build needs the API running**, because `generateStaticParams` reads the client list.
  1. Start MongoDB with `docker compose up -d`.
  2. Start the API with `npm run start -w backend` in the background. It reads `backend/.env`.
  3. Wait until `http://localhost:3001` answers, then run the build.
  4. Stop the API afterwards.
  - Stop only the processes you started.
- **Add no dependencies.** Next handles `server-only` itself, so import it without installing it. Don't install or switch Node.
- **Never read or copy from other projects in `~/Desktop/pp`.**
- **Read the bundled docs.** Next 16.5 differs from older versions: read `node_modules/next/dist/docs/` before using an API you're unsure of.
- **Code:** 6 characters from `[a-z0-9]`, made with `crypto.randomInt`. It has a unique index and is immutable. A malformed code never reaches the backend.
- **Limits.** The backend schema enforces these, and the form mirrors them as HTML limits:
  - `name`: 1–100 characters.
  - `thankYouText`: 1–300 characters.
  - `reviews`: 0–3 items, each 1–1000 characters.
  - `buttons`: any number. Each `label` is 1–40 characters, and each `url` must parse with protocol `https:`.
  - `logo`: at most 102400 bytes decoded, and only `image/png`, `image/jpeg` or `image/webp`.
  - `active`: defaults to `true`.
- **Exact text** (from the spec, or set by this plan):
  - `Tap a review to copy it:`
  - `Copied! Now tap a review button below and paste it.`
  - `Couldn't copy. Press and hold the text to copy it.`
  - `This page doesn't exist.`
  - `Loading… the backend can take up to a minute to wake up.`
  - The validation messages `At most 3 reviews`, `Button links must start with https://` and `Logo must be 100 KB or smaller`.
- **Environment variables:**
  - Backend: `MONGODB_URI`, `ADMIN_API_KEY`, and optionally `PORT`.
  - Frontend: `BACKEND_URL`, `ADMIN_API_KEY`, `ADMIN_USER` and `ADMIN_PASSWORD`.
  - Local example values: `ADMIN_API_KEY=dev-admin-key` (the same in both apps), `ADMIN_USER=admin`, `ADMIN_PASSWORD=change-me` and `BACKEND_URL=http://localhost:3001`.
- **Privacy:** every page is `noindex, nofollow`. Nothing records customer activity: no cookies and no analytics.
- **Formatting:** run `npx prettier --write` on the files you change.

## Review Focus

There are no tests, so reviewers check these on purpose, and the user checks the rest by hand using the deploy checklist (Task 4).

1. **Copying on real phones** (iPhone Safari, Android Chrome), including plain `http://` on the local network, where `navigator.clipboard` is missing. Expected: the text is copied through the fallback, or the press-and-hold message appears.
   - Reviewers check the fallback in `copyText` (Task 2).
   - The user checks it with the phone step in the deploy checklist.
2. **Saving in a real browser with JavaScript on.** Expected: Save gets through on the credentials from the password prompt. A rejected save (a bad link, a logo that's too big) shows the message and keeps the typed text.
   - Reviewers check the controlled fields and the error path (Task 3).
   - The user checks it in the local walkthrough.
3. **Render asleep when the admin opens or when Vercel builds.** Expected: the admin shows the loading text and loads within about a minute. A build that times out fails, and Vercel keeps the last good deployment.
   - The checklist covers it with its "wake the backend first" step and the live check (Task 4).
4. **Button rows:** many rows, moved rows and blank rows. Expected: the page shows exactly the saved order, and blank rows are dropped.
   - Reviewers trace the order through form, action, API and page, and check that the action drops blank rows (Task 3).
5. **Long unbroken text** (a 300-character word) on a 320 px phone. Expected: the text wraps and the page never scrolls sideways.
   - Reviewers check `break-words` on the tap page's text blocks (Task 2).
   - The user looks at it on a phone.

## File map

- **Backend (`backend/src/`):**
  - `clients/client.schema.ts`: the schema with every validator, the `Client` type, `CLIENT_MODEL` and `newCode()`.
  - `clients/clients.service.ts`: the reads, create (retrying on a duplicate code), and update. It also maps documents to API shapes and turns validation errors into 400s.
  - `clients/clients.controller.ts`: the public and admin controllers, `AdminKeyGuard`, and the startup check for `ADMIN_API_KEY`.
  - Modify `app.module.ts` and `main.ts`. Delete the scaffold samples `app.controller.ts` and `app.service.ts`.
- **Frontend (`frontend/src/`):**
  - `lib/clients.ts`: the server-only Nest client, with shared types and `tagUrl()`.
  - `lib/copy.ts`: `copyText()`.
  - `lib/admin-auth.ts`: `isAdminRequest()`.
  - `proxy.ts`.
  - `app/t/[code]/page.tsx` and `app/t/[code]/reviews.tsx`.
  - `app/not-found.tsx`.
  - `app/pradeepadmingill/`: `page.tsx`, `loading.tsx`, `actions.ts`, `client-form.tsx`, `tag-link.tsx`, `new/page.tsx` and `[code]/page.tsx`.
  - Modify `app/layout.tsx`. Delete `app/page.tsx` and the scaffold's `public/*.svg`.
- **Docs and config:** create `docs/deploy-checklist.md` and `frontend/.env.example`. Modify `README.md`, `backend/AGENTS.md` and `backend/.env.example`.

---

### Task 1: Clients API (backend)

**Files:**

- Create: `backend/src/clients/client.schema.ts`, `backend/src/clients/clients.service.ts`, `backend/src/clients/clients.controller.ts`
- Modify: `backend/src/app.module.ts`, `backend/src/main.ts`, `backend/.env.example`, `backend/.env` (local, git-ignored), `backend/AGENTS.md:28`
- Delete: `backend/src/app.controller.ts`, `backend/src/app.service.ts`

**Interfaces:**

- **Consumes:** the existing `MONGODB_URI` check in `app.module.ts`.
- **Produces:** the HTTP contract that Tasks 2–3 call.
  - **Shapes:**
    - `ClientApi = { code, name, thankYouText, reviews: string[], buttons: { label, url }[], active, logo?: { contentType, base64 } }`. Both reads return this shape; on the public read, `active` is always `true`.
    - `ClientInput = { name, thankYouText, reviews, buttons, active?, logo?: { contentType, base64 } | null }`
  - **Public:** `GET /clients/:code` returns 200 `ClientApi` for an active client, and 404 otherwise.
  - **Admin** (needs the `x-admin-key` header, otherwise 401):
    - `GET /admin/clients` returns 200 `{ code, name, active, updatedAt }[]`, sorted by name, inactive clients included.
    - `GET /admin/clients/:code` returns 200 `ClientApi`, or 404.
    - `POST /admin/clients` takes a `ClientInput` and returns 201 `ClientApi`.
    - `PATCH /admin/clients/:code` takes a `Partial<ClientInput>` and returns 200 `ClientApi`, or 404.
      - Keys left out of the body stay unchanged.
      - `logo: null` removes the logo.
      - `code` is ignored.
  - **Validation failure:** 400 with Nest's standard body. Its `message: string[]` holds one entry per broken rule.

- [ ] **Step 1: Write the schema in `backend/src/clients/client.schema.ts`.**
  - **Exports:**
    - `CLIENT_MODEL = 'Client'`.
    - `newCode(): string`, which returns 6 characters, each `alphabet[randomInt(36)]` from `a–z0–9`.
    - `interface Client`, following the spec's data model. It has `logo?: { data: Buffer; contentType: string } | null`, plus `createdAt` and `updatedAt`.
    - `ClientSchema`, a plain `new Schema<Client>(…, { timestamps: true })`.
  - **Rules:** every limit in Global Constraints is a schema rule, and string fields use `trim`.
    - `code` is `required`, `unique` and `immutable`.
    - **Reviews:** each element is `{ type: String, trim: true, required: true, maxlength: 1000 }`. An array validator caps the list at 3, with the message `At most 3 reviews`.
    - **Sub-schemas:** `buttons` and `logo` are sub-schemas with `_id: false`.
    - **Button URL:** the validator is `new URL(v).protocol === 'https:'` inside a try, with the message `Button links must start with https://`.
    - **Logo:** `data` is a required `Buffer` with `length <= 102400` and the message `Logo must be 100 KB or smaller`. `contentType` is an `enum` of the three image types.

- [ ] **Step 2: Write the service in `backend/src/clients/clients.service.ts`.**
  - **Class:** `ClientsService` takes `@InjectModel(CLIENT_MODEL) clients: Model<Client>`. The file also exports the types `ClientApi`, `ClientSummaryApi` and `ClientInput`.
  - **Methods:**
    - `findActive(code)` and `findAny(code)` return `Promise<ClientApi | null>`.
    - `list()` returns `Promise<ClientSummaryApi[]>`.
    - `create(input)` tries up to 5 times, each with a fresh `newCode()`. It retries only on a duplicate key (`code === 11000`).
    - `update(code, input)` does `findOne`, then `doc.set(fields)`, then `doc.save()`. Saving runs full document validation, the same as on create; update validators would skip some rules.
  - **Body to fields:** copy only the keys present among `name`, `thankYouText`, `reviews`, `buttons`, `active` and `logo`. A logo object becomes `{ contentType, data: Buffer.from(base64, 'base64') }`, and `null` stays `null`.
  - **Errors:** every save maps `mongoose.Error.ValidationError` to `new BadRequestException(Object.values(e.errors).map(x => x.message))`.
  - **Output:** `toApi(doc)` builds `ClientApi`. Read single clients as full documents, not `.lean()`, because a lean read returns `logo.data` as a BSON `Binary` instead of a `Buffer`.

- [ ] **Step 3: Write the controllers in `backend/src/clients/clients.controller.ts`.**
  - **Startup check** (at module top level): `if (!process.env.ADMIN_API_KEY) throw new Error('ADMIN_API_KEY is not set: copy backend/.env.example to backend/.env')`.
  - **`AdminKeyGuard`:** compares the `x-admin-key` header with the key, using `timingSafeEqual` over the SHA-256 digests of both. On a mismatch it throws `UnauthorizedException`, because returning `false` would give 403 instead of 401.
  - **Controllers:**
    - `ClientsController` (`'clients'`) serves the public route.
    - `AdminClientsController` (`'admin/clients'`, with `@UseGuards(AdminKeyGuard)`) serves the admin routes in the Interfaces block.
    - A missing client throws `NotFoundException`.

- [ ] **Step 4: Wire everything up.**
  - **`app.module.ts`:**
    - Add `MongooseModule.forFeature([{ name: CLIENT_MODEL, schema: ClientSchema }])`.
    - Register both controllers and `ClientsService`.
    - Remove the sample controller and service, and delete their files.
  - **`main.ts`:** use `NestFactory.create<NestExpressApplication>` and `app.useBodyParser('json', { limit: '1mb' })`. A 100 KB logo is about 137 KB of base64, and Express's default limit is 100 KB.
  - **Env files:** add `ADMIN_API_KEY=dev-admin-key` to `backend/.env.example` and to the local `backend/.env`.
  - **`backend/AGENTS.md:28`:** replace "`AppController` and `AppService` are samples" with "`src/clients/` holds the clients API; its admin routes need an `x-admin-key` header equal to `ADMIN_API_KEY`".

- [ ] **Step 5: Build and lint**

Run: `npm run build -w backend && npm run lint -w backend`
Expected: `nest build` exits 0, and oxlint reports no problems.

### Task 2: Tap page

**Files:**

- Create: `frontend/src/lib/clients.ts`, `frontend/src/lib/copy.ts`, `frontend/src/app/t/[code]/page.tsx`, `frontend/src/app/t/[code]/reviews.tsx`, `frontend/src/app/not-found.tsx`, `frontend/.env.example`, `frontend/.env.local` (local, git-ignored)
- Modify: `frontend/src/app/layout.tsx`
- Delete: `frontend/src/app/page.tsx`, `frontend/public/{file,globe,next,vercel,window}.svg`

**Interfaces:**

- **Consumes:** Task 1's HTTP contract.
- **Produces:**
  - **`lib/clients.ts`** (its first line is `import 'server-only'`):
    - Types: `Button`, `Logo`, `Client` (mirrors `ClientApi`) and `ClientSummary`.
    - `getPublicClient(code: string): Promise<Client | null>`. A 404 gives `null`; any other non-2xx status throws.
    - `listClients(): Promise<ClientSummary[]>`.
    - Every call goes to `BACKEND_URL` with `x-admin-key: ADMIN_API_KEY`. If either is unset, the call throws `BACKEND_URL and ADMIN_API_KEY must be set (see frontend/.env.example)`.
  - **`lib/copy.ts`:** `copyText(text: string): Promise<boolean>`. It tries `navigator.clipboard.writeText` first. If that's unavailable, it falls back to a hidden read-only `<textarea>` plus `document.execCommand('copy')`. It returns `false` only if both fail.
  - **Cache tag name:** `client-<code>`.

- [ ] **Step 1: Write `lib/clients.ts` and `lib/copy.ts`** as described in the Interfaces block above.

- [ ] **Step 2: Write the page in `frontend/src/app/t/[code]/page.tsx`.**
  - **`export const ensureStatic = 'navigation'`:**
    - The build fails if the page ever reads per-request or uncached data.
    - When a code wasn't built ahead of time, its first request waits for the complete page, and Next stores that page (see `node_modules/next/dist/docs/app/api-reference/file-conventions/route-segment-config/ensureStatic.md`).
    - This is how the spec's "taps never wait" is enforced.
  - **`async function getClient(code: string)`:**
    - It starts with `'use cache'`, ``cacheTag(`client-${code}`)`` and `cacheLife('max')`, then returns `getPublicClient(code)`.
    - With `max`, the stored page refreshes in the background after 30 days, so a refresh never blocks a tap.
    - The tag is set before the fetch, so a not-found result is tagged too, and switching the client back on refreshes it.
  - **`generateStaticParams()`:** returns the active codes from `listClients()`. When there are none, it returns `[{ code: '__placeholder__' }]`, because Cache Components rejects an empty list (see `node_modules/next/dist/docs/messages/empty-generate-static-params.md`). The placeholder fails the code check.
  - **Code check:** the page and `generateMetadata` (title = the client's name) both `await params` and test `/^[a-z0-9]{6}$/` before any fetch. They call `notFound()` when the code is malformed or `getClient` returns `null`.
  - **Layout:** one centered, mobile-first column, in this order. Sections without content aren't rendered.
    - The logo, as an `<img>` with a `data:` URL and `alt` set to the client's name. Put `{/* eslint-disable-next-line @next/next/no-img-element */}` above it.
    - The client's name, as the `h1`.
    - The thank-you text.
    - `Tap a review to copy it:`, then `<Reviews>`.
    - The buttons in saved order, as plain `<a href>` links that open in the same tab.
  - **Text blocks:** add `whitespace-pre-line break-words`.

- [ ] **Step 3: Write the reviews in `frontend/src/app/t/[code]/reviews.tsx`.**
  - **Signature:** `'use client'`, `Reviews({ reviews }: { reviews: string[] })`.
  - **Each card:**
    - The card is a `<div>` whose `onClick` copies the review.
    - The text sits in a selectable `<p>`, so the press-and-hold fallback works.
    - The card also has a visible `<button type="button">Copy</button>` with no handler of its own. Its click bubbles to the card, which serves keyboard and screen-reader users.
  - **Toast:** uses `aria-live="polite"` and shows the success or failure text for about 4 seconds.

- [ ] **Step 4: Not-found page and root layout.**
  - **`app/not-found.tsx`:** renders `This page doesn't exist.`
  - **`layout.tsx`:** set `metadata` to `{ title: 'nfcTag', robots: { index: false, follow: false } }`. This covers the tap, admin and not-found pages.
  - **Deletions:** remove `app/page.tsx`, so `/` shows the not-found page, and the five scaffold SVGs.

- [ ] **Step 5: Env.** Create `frontend/.env.example` with the four variables and their local example values. Add a comment saying `ADMIN_API_KEY` must equal the backend's. Copy the file to `frontend/.env.local`.

- [ ] **Step 6: Build and lint, with the API running (see Global Constraints)**

Run: `npm run build -w frontend && npm run lint -w frontend`
Expected:

- `next build` exits 0. That includes the `ensureStatic` validation. The empty dev database also exercises the placeholder param.
- The build output lists `/t/[code]`.
- ESLint is clean.

### Task 3: Admin panel

**Files:**

- Create: `frontend/src/lib/admin-auth.ts`, `frontend/src/proxy.ts`, `frontend/src/app/pradeepadmingill/{page,loading}.tsx`, `frontend/src/app/pradeepadmingill/{actions.ts,client-form.tsx,tag-link.tsx}`, `frontend/src/app/pradeepadmingill/new/page.tsx`, `frontend/src/app/pradeepadmingill/[code]/page.tsx`
- Modify: `frontend/src/lib/clients.ts`

**Interfaces:**

- **Consumes:** `lib/clients.ts` and `copyText` from Task 2, and the admin routes from Task 1.
- **Produces:**
  - **Additions to `lib/clients.ts`:**
    - `type ClientInput = { name; thankYouText; reviews; buttons; active; logo?: Logo | null }`
    - `type SaveResult = { ok: true; client: Client } | { ok: false; errors: string[] }`
    - `getClientForAdmin(code): Promise<Client | null>`
    - `createClient(input: ClientInput): Promise<SaveResult>` and `updateClient(code: string, input: ClientInput): Promise<SaveResult>`. A 400 becomes `{ ok: false, errors }`, taken from `message` and normalized to an array. Any other failure throws.
    - `tagUrl(code: string): string` returns `https://${VERCEL_PROJECT_PRODUCTION_URL}/t/<code>` when that Vercel system variable is set, and `http://localhost:3000/t/<code>` otherwise. On Vercel the variable always holds the production domain, even on a preview URL.
  - **`lib/admin-auth.ts`:** `isAdminRequest(authorization: string | null): boolean`. It returns true only when `ADMIN_USER` and `ADMIN_PASSWORD` are set and the header equals `Basic ` + base64(`user:password`), compared with `timingSafeEqual` over the SHA-256 digests of both.
  - **`actions.ts`** (`'use server'`): `type FormState = { errors: string[] }` and `saveClient(code: string | null, prev: FormState, formData: FormData): Promise<FormState>`.
  - **Form field names:**
    - `name` and `thankYouText`.
    - `review`, three times.
    - Repeated `buttonLabel`/`buttonUrl` pairs.
    - `logo` (a file).
    - The checkboxes `removeLogo` and `active`.

- [ ] **Step 1: Add the new functions to `lib/clients.ts`, and write `lib/admin-auth.ts` and `proxy.ts`** as described in the Interfaces block above.
  - **`proxy.ts`:**
    - It exports `proxy(request: NextRequest)`.
    - It lets the request through when `isAdminRequest(request.headers.get('authorization'))` holds. Otherwise it returns 401 with `WWW-Authenticate: Basic realm="admin"`.
    - Its `config.matcher` is `['/pradeepadmingill', '/pradeepadmingill/:path*']`.
  - In Next 16 the proxy runs on Node by default, so `node:crypto` is available.

- [ ] **Step 2: Write `saveClient` in `actions.ts`.**
  1. **Check the password.** Unless `isAdminRequest((await headers()).get('authorization'))` holds, `throw new Error('Unauthorized')`. Server Actions can be reached by a direct POST, so each one checks for itself (see `node_modules/next/dist/docs/app/guides/data-security.md`).
  2. **Build a `ClientInput` from the form:**
     - Trim every string and drop empty reviews.
     - Pair `buttonLabel[i]` with `buttonUrl[i]`, and drop rows where both are empty.
     - `active` is `=== 'on'`.
     - For the logo:
       - A non-empty `logo` file becomes `{ contentType: file.type, base64 }`.
       - Otherwise, a checked `removeLogo` gives `null`.
       - Otherwise, leave `logo` out.
  3. **Save.** Call `createClient` when `code` is null, and `updateClient` otherwise. On `ok: false`, return `{ errors }`.
  4. **Refresh and redirect.** Call ``updateTag(`client-${client.code}`)``, then ``redirect(`/t/${client.code}`)``.
     - Keep the redirect outside any try block.
     - Opening the page right away renders and stores it while the backend is awake.

- [ ] **Step 3: Write the form in `client-form.tsx`.**
  - **Signature:** `'use client'`, `ClientForm({ action, initial }: { action: (prev: FormState, formData: FormData) => Promise<FormState>; initial: Client | null })`, with `useActionState(action, { errors: [] })`.
  - **Controlled fields:** the name, the thank-you text, the 3 reviews, the button rows and `active` all live in one `useState`, seeded from `initial`.
    - A new client starts with empty text, 3 empty reviews, no buttons and `active` on.
    - This matters because React 19 resets uncontrolled fields after every action. That reset would wipe the typed text when a save returns errors.
  - **HTML limits** mirror Global Constraints:
    - `required` and `maxLength` on the text fields.
    - Button URLs use `type="url"` with `pattern="https://.*"`.
    - The logo input uses `accept="image/png,image/jpeg,image/webp"`.
  - **Logo size:** a picked file over 102400 bytes shows `Logo must be 100 KB or smaller` and clears the input, in `onChange`. Otherwise Next's 1 MB Server Action body limit fails the save before the backend can explain why.
  - **Button rows:** each row has a label and a URL, with Add, Remove, Up and Down controls.
  - **Edit mode:** show the current logo as a preview, with a `removeLogo` checkbox.
  - **Errors:** a `role="alert"` list above the fields.
  - **Save button:** disabled and labeled `Saving…` while the save is pending.

- [ ] **Step 4: Write the pages.**
  - **`loading.tsx`:** renders `Loading… the backend can take up to a minute to wake up.` It's also the Suspense boundary Cache Components needs for these uncached reads.
  - **`page.tsx`:**
    - Calls `listClients()` and shows a "New client" link.
    - Shows one row per client: the name, the code, Active or Off, `<TagLink url={tagUrl(code)} />`, "Open page" (`/t/<code>`, in a new tab) and "Edit" (`/pradeepadmingill/<code>`).
  - **`new/page.tsx`:** renders `<ClientForm action={saveClient.bind(null, null)} initial={null} />`.
  - **`[code]/page.tsx`:**
    - Calls `getClientForAdmin(code)`, or `notFound()` if there's no such client.
    - Renders `<TagLink>` and `<ClientForm action={saveClient.bind(null, code)} initial={client} />`.
  - **`tag-link.tsx`:** `'use client'`, `TagLink({ url }: { url: string })`. It shows the URL and a Copy button that calls `copyText`. The button reads `Copied!` for 2 seconds.

- [ ] **Step 5: Build and lint, with the API running (see Global Constraints)**

Run: `npm run build -w frontend && npm run lint -w frontend`
Expected: `next build` exits 0, and its route list includes `/pradeepadmingill`, `/pradeepadmingill/new` and `/pradeepadmingill/[code]`. ESLint is clean.

### Task 4: Docs and deploy checklist

**Files:**

- Create: `docs/deploy-checklist.md`
- Modify: `README.md`

**Interfaces:**

- **Consumes:** the variable names, paths and commands from Tasks 1–3.

- [ ] **Step 1: Write `docs/deploy-checklist.md`, in this order.**
  1. **Try it locally first** (this replaces the build's tests, which the user skipped). Run `npm run dev`, then:
     - Open `/pradeepadmingill`. It asks for the password from `frontend/.env.local`.
     - Create a client with a logo and 3 buttons. Move one button, and check the page.
     - Edit the client and check the page changes.
     - Save with an `http://` link and check that the message shows and the typed text stays.
     - Switch the client off and check its page says it doesn't exist. Switch it back on.
     - For the stored page, run the production build: `npm run build -w frontend && npm run start -w frontend` with the API running. Open `/t/<code>`, stop the API, and reload. It must still load at once.
     - On phones, open `http://<Mac's IP>:3000/t/<code>` in iPhone Safari and Android Chrome. Tap a review and paste it into Notes (plain `http` exercises the fallback), and check that long text wraps.
  2. **Push the repo to GitHub.**
  3. **Set up Atlas:**
     - Create an M0 cluster and a database user with a strong password.
     - Set network access to `0.0.0.0/0`. Render's free plan has no fixed outgoing IPs, so the password is what protects the database.
     - `MONGODB_URI` ends in `/nfctag`.
  4. **Set up Render:** a web service from the repo root.
     - Build command: `npm ci --include=dev && npm run build -w backend`
     - Start command: `npm run start:prod -w backend`
     - Environment: `MONGODB_URI`, and `ADMIN_API_KEY` from `openssl rand -hex 32`
     - Node comes from `.nvmrc`.
  5. **Set up Vercel:**
     - Root Directory: `frontend`.
     - Environment:
       - `BACKEND_URL`: the Render URL.
       - `ADMIN_API_KEY`: the same value as on Render.
       - `ADMIN_USER` and `ADMIN_PASSWORD`.
     - Keep "Automatically expose System Environment Variables" on. The admin's tag links use `VERCEL_PROJECT_PRODUCTION_URL`.
  6. **Before every frontend deploy, including each push to `main`:**
     - Open the Render URL and wait for any answer. The build reads the client list from the backend, and it fails if Render is still waking up.
     - A failed build leaves the last good deployment live, so just redeploy.
  7. **Do the live check before writing any tag:**
     - Create a client, wait more than 15 minutes, then open `/t/<code>` on a phone. It must load at once.
     - Edit the client and repeat.
  8. **Write the tags.** Use NFC Tools to write the admin's tag link for each client onto that client's tags.

- [ ] **Step 2: Update `README.md`.**
  - **Quick start:** add `cp frontend/.env.example frontend/.env.local`.
  - **URLs table:** add rows for:
    - Admin: `http://localhost:3000/pradeepadmingill`, using the user and password from `frontend/.env.local`.
    - Tap page: `http://localhost:3000/t/<code>`.
  - **Scripts:** note that `npm run build` needs the API running, because the frontend build reads the client list.
  - **Configuration:** list both apps' variables.
  - **Deployment:** link to `docs/deploy-checklist.md`.

- [ ] **Step 3: Format and cross-check**

Run: `npx prettier --check README.md docs/deploy-checklist.md && for v in MONGODB_URI ADMIN_API_KEY BACKEND_URL ADMIN_USER ADMIN_PASSWORD; do grep -q $v README.md && grep -q $v docs/deploy-checklist.md || echo "missing $v"; done`
Expected: `All matched files use Prettier code style!` and no `missing` lines.
