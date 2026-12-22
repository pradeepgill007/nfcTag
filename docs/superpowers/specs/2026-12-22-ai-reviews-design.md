# nfcTag: AI-written review pool — design

**Date:** 2026-12-22 · **Status:** approved 2026-12-22 · **Size:** project

Builds on `2026-12-21-tap-to-review-design.md` (the app) and `2026-12-22-client-details-for-ai-design.md` (category, sub category, location and notes for AI, plus the public/admin type split). That earlier change is built first. This design assumes its fields and types exist.

## Intent

The user wants good review texts for every client without writing them by hand. An AI writes them from the client's details, in batches the admin asks for.

Each client keeps a pool of reviews. A review that a customer copies counts as used, and it isn't offered again while unused ones remain. This also cuts down on many customers posting the same text, which Google can remove as spam.

## Goals

- **Writing:** when the admin presses "Write 5 reviews" on a client's edit page, OpenAI's Luna model writes up to 5 German review texts from the client's details. The texts are stored in MongoDB. The user set the batch size to 5 for now.
- **Used reviews:** each review has a `used` flag. When a customer taps Copy on an unused review, it's marked used and drops off the tap page at the page's next refresh.
- **Tap page order:** the page shows unused reviews first. Used ones are only a backup, for when there aren't enough unused to fill the 3 slots.
- **Admin, per client:** the user can see every review with its used state, write 5 on demand, add their own and delete any.
- **Admin, client list:** shows how many unused reviews each client has left. It flags clients with fewer than 3, which is when the tap page starts filling in with used ones (my call: since nothing refills on its own, the admin needs to see who's running low).
- **Tap page:** stays a stored static page that opens at once and never waits on the backend or the AI.

## Non-goals

- **Writing reviews automatically, decided by the user.** There's no refill after copies, no writing on save and no schedule. Only the admin's button writes.
- Knowing whether a customer actually posted the review. A copy is the only signal.
- Stats about copies beyond the `used` flag and the unused count.
- Editing a review's text. Delete it and add a new one instead (my call).
- Approving batches before they go live.
- Languages other than German. Per-client style settings.

## Anti-goals

- The tap page waiting on the backend or the AI, for any reason.
- Storing anything about a customer: no cookies, no IPs, no identities. A copy report carries only the client code and review id.
- The OpenAI key outside the backend. It never reaches Vercel or a browser.
- Copies and admin actions overwriting each other's changes to the review list.

## Constraints

- **Free plans:** Vercel Hobby, Render free (sleeps after 15 minutes and takes about a minute to wake) and Atlas M0.
- **Vercel Functions on Hobby run up to 300 seconds** (default and maximum). That's long enough for a copy report to wait for Render to wake.
- **No tests, by the user's rule.** Verify with `npm run build` and `npm run lint`. Manual checks go to the user. No commits unless the user asks.
- **New backend dependency:** the official `openai` npm package. While Node 26 isn't active, install it with `npx -y npm@11.21.3 install openai -w backend` (npm 11.4.2 crashes on install).
- **Frontend env values live in `frontend/.env`.** Never create `frontend/.env.local`. This change adds no frontend env values.

## Decisions the user made in conversation

- **When the AI writes:** batches stored in the DB, written only when the admin presses the button.
  - At first the user asked for an automatic refill of 20 when fewer than 5 unused were left.
  - After reading the first draft, they changed it to the button only.
  - They then capped each batch at 5 reviews for now.
- **Used reviews:** a review counts as used once a customer copies it. Used reviews aren't offered while unused ones remain, and they're the backup when unused ones run short.
- **Old reviews:** the hand-typed reviews become unused entries.
- **Recording copies is OK.** This narrows the first design's anti-goal "storing anything a customer does". Only the review's `used` flag changes, and nothing about the customer is stored.
- **New batches go live right away.** They're written to the DB, and the page picks them up when it next refreshes.
- **Language:** German.
- **Style:** mixed and casual, at most 3 sentences, about 100–150 characters each.
- **Model:** OpenAI's Luna, chosen because it's cheap.
- **The tap page stays static.**
- **Copy reports go through a small Vercel endpoint** (approach 1 below).

## Approaches

How a copy gets back to the database while the page stays static:

1. **Through a small endpoint on Vercel. Picked by the user.**
   - The page and the endpoint are on the same site, so there's no CORS.
   - The endpoint calls the backend with the admin key, then marks the stored page out of date.
   - Next.js serves the old page to the next visitor while it rebuilds it in the background.
2. **The phone reports straight to the backend.** This needs a public write endpoint on the backend, CORS (which the first design ruled out), and a secret callback from the backend to Vercel to refresh the page.
3. **Dropped: the page loads reviews live from the backend.** Customers would wait up to a minute for the sleeping backend.

**When the AI writes** (the user picked the pool with used flags, written on the admin's button, over these):

- 3 fixed texts written once in the admin.
- A shuffled batch with no used tracking.
- Fresh texts on every tap.
- The customer picks what they liked and the AI writes the review.

## Design

### Data model (`client.schema.ts`)

- `reviews` becomes an array of subdocuments, replacing `string[]` and its max-3 validator:
  - `_id` (the review id, Mongo's default)
  - `text`: string, trim, required, max 1000
  - `used`: boolean, default `false`
- **Every change to `reviews` is one atomic update**, never a rewrite of the whole array:
  - `$push` to add a review or a batch.
  - `$pull` to delete one.
  - A positional `$set` with `$elemMatch` on `_id` and `used: false` to mark one used.

  This rule is what keeps a customer's copy and an admin action that happen at the same moment from overwriting each other.
- The client form no longer sends `reviews`. `reviews` comes out of `ClientInput` and `FIELDS`, so a client Save never touches the list.

**Old data:**

- Existing documents hold `reviews` as plain strings.
- On startup, `ClientsService.onModuleInit` converts them to `{ _id: new ObjectId(), text, used: false }`.
- It works on the native collection (`model.collection`), so Mongoose never reads the old shape.
- It's safe to run again: it only touches documents whose `reviews` holds strings, so after the first boot it finds nothing.

### Review writer (backend, new file `backend/src/clients/review-writer.ts`)

- **Function:** `writeReviews(details: { name, category, subCategory, location, aiNotes }, earlier: string[]): Promise<string[]>`.
- **Batch size:** `BATCH_SIZE = 5`, a constant in this file. Raising it later is a one-line change.
- **Client:** the `openai` package with `new OpenAI()`, which reads `OPENAI_API_KEY`.
- **Call:** the Responses API with model `gpt-6-luna` (my call: the newest Luna, $0.10 per million input tokens and $0.50 per million output tokens) and `reasoning: { effort: 'low' }` (my call). Use Structured Outputs with a JSON schema for `{ reviews: string[] }`. Set a timeout of 5 minutes per try, with 1 retry (the user's call).
- **How the AI knows the earlier reviews:** the AI keeps no memory between calls. It only knows what each request sends. When the button is pressed, the backend reads the client's document from MongoDB, takes the texts of its last 100 reviews (used or not) as `earlier`, and sends them with the details.
- **What the prompt must say:**
  - Write `BATCH_SIZE` Google reviews in German, each from a different happy customer of this business.
  - Casual, with mixed tone and length. At most 3 sentences and about 100–150 characters each. First person, with varied openings and wording.
  - Use only facts from the details. Never invent dishes, prices, staff names or events.
  - No emojis, no hashtags, no star ratings written in the text, and no mention of AI.
  - Don't repeat or closely paraphrase any of the earlier reviews.
- **After the call:**
  - Trim each text.
  - Drop empty texts, texts over 250 characters, and duplicates (ignoring case) of each other or of `earlier`.
  - If nothing is left, throw.
- **What OpenAI receives:** only business details and earlier reviews, never anything about customers.
- **Cost:** a batch costs well under a cent, including the earlier reviews.

### Backend API

All of these are admin routes, behind `x-admin-key`.

- **`POST /admin/clients/:code/reviews/write`** writes a batch of up to `BATCH_SIZE` (5) reviews.
  - It reads the client, calls `writeReviews`, `$push`es the results and returns the client.
  - If the AI fails, it returns 502 with the reason, and nothing is saved.
  - There's no lock. The admin button is disabled while a batch is being written.
- **`POST /admin/clients/:code/reviews/:id/used`** returns 204.
  - It marks the review used, atomically and only if it's unused. Nothing else happens.
  - An unknown code or id returns 404.
- **`POST /admin/clients/:code/reviews`** with `{ text }` adds the user's own review, unused, and returns the client.
- **`DELETE /admin/clients/:code/reviews/:id`** returns the client.
- **`POST /admin/clients` and `PATCH /admin/clients/:code`** stay as today, except that `ClientInput` loses `reviews`. Saving never calls the AI.
- **Admin client response:** `reviews` come back as `{ id, text, used }[]`, in stored order.
- **Admin list** (`GET /admin/clients`): each item adds `unusedCount: number`.
- **Public `GET /clients/:code`:**
  - `reviews` is `{ id, text }[]`: up to 3 unused reviews, picked at random by the backend.
  - `backupReviews` is `{ id, text }[]`: used reviews, picked at random, filling the slots left when fewer than 3 are unused.
  - The pick happens each time the page is built or rebuilt (after a copy or an admin change), so the stored HTML already holds the reviews and nothing shifts when the page loads. Changed after the user saw the buttons jump when the browser did the pick.
  - No `used` flags are sent.
- **Boot check:** `OPENAI_API_KEY` is required at startup, with the same kind of error as `MONGODB_URI`. Add it to `backend/.env.example` with an empty value.

### Copy report (frontend, new route `frontend/src/app/api/copied/route.ts`)

- **`POST` with `{ code, id }`:**
  - Returns 400 unless `code` matches `CODE` and `id` matches `^[a-f0-9]{24}$`.
  - Calls `markReviewUsed(code, id)` (new in `lib/clients.ts`, using the admin key), then `revalidateTag('client-' + code, 'max')`.
  - Returns 204.
  - If the backend fails, it logs, skips the revalidate and still returns 204. The customer never sees it either way.
- **The route is public:** the admin proxy only matches `/pradeepadmingill`.
- **Timing:** it may wait up to Render's wake time, which is within Vercel's 300 seconds. No `maxDuration` config is needed.

### Tap page (`frontend/src/app/t/[code]/`)

- `TapContent` passes `code`, `client.reviews` and `client.backupReviews` to `<Reviews>`.
- **`Reviews` (client component):**
  - Shows `reviews`, then `backupReviews`, as the backend picked them. They're in the stored HTML, so the buttons never move.
  - Everyone who opens the page between two rebuilds sees the same 3 reviews.
  - On Copy of an unused review, before the existing copy, toast and Google redirect, it calls `navigator.sendBeacon('/api/copied', <JSON Blob of { code, id }>)`. If `sendBeacon` is missing, it uses `fetch(…, { method: 'POST', keepalive: true })`. Either way the report survives the jump to Google.
  - Copying a backup review sends no report, because it's already used.
  - Everything else stays as today. The section is hidden when both lists are empty.
- **The page stays fully static.** `ensureStatic = 'navigation'` stays and still has to pass the build.

### Admin (`frontend/src/app/pradeepadmingill/`)

- **`client-form.tsx`:** the three review boxes go. Reviews are managed in the list below.
- **`actions.ts` (`saveClient`):** unchanged. It calls `updateTag`, then redirects to `/t/<code>`.
- **Client list (`page.tsx`):** each row shows "N unused". When N is below 3, the row is flagged, for example in red: "Only 2 unused, write more".
- **Edit page (`[code]/page.tsx`):** below the form, a Reviews section shows:
  - A count, such as "12 unused · 8 used".
  - A "Write 5 reviews" button. It's disabled and shows "Writing…" while it runs, and errors show next to it.
  - An add box with an Add button.
  - The list, unused first, each review with a Used or Unused label and a Delete button.
- **Server actions:** each of the three new ones (write, add, delete):
  - Re-checks admin auth the way `saveClient` does.
  - Calls the backend.
  - Calls `revalidateTag('client-<code>', 'max')`, then `refresh()` from `next/cache` so the edit page re-renders with the new list.

  Not `updateTag`. That makes the next visitor wait for a fresh build, which would mean waiting on the sleeping backend, and the anti-goals rule that out. With `'max'`, the next customer gets the old page once while it rebuilds in the background. That's the same one-visit lag the user accepted for copies (my call, raised by the builder check).
- **New client page:** no Reviews section. A new client has no reviews until the admin presses the button on its edit page.
- **`lib/clients.ts`:**
  - Adds `Review { id, text, used }`, `PublicReview { id, text }`, `markReviewUsed`, `addReview`, `deleteReview` and `writeReviewBatch`.
  - `ClientInput` loses `reviews`. `ClientSummary` gains `unusedCount`. `PublicClient` gains `backupReviews`.

### Deploy checklist (`docs/deploy-checklist.md`)

- **Render:** add `OPENAI_API_KEY` to the environment.
- **OpenAI key:** Restricted, with only Responses (`/v1/responses`) set to Write. Set a monthly budget on the OpenAI project.
- **OpenAI credit:** `gpt-6-luna` isn't available on OpenAI's free tier, so the account needs paid credit.
- **Deploy order:**
  1. Push, then wait until Render shows the new backend live.
  2. Redeploy on Vercel. Vercel's build renders the tap pages from whichever backend is live. The old backend sends reviews as plain strings, which would leave the stored pages with empty review cards.
  3. Don't edit clients between the two deploys.

## Verification

Run `npm run build` and `npm run lint`. Both must pass, and the tap page must still build as static.

The user then checks these by hand:

1. **New client:** save it, open its edit page and press "Write 5 reviews". The list shows 5. Open the tap page and reload once, and it shows 3 reviews.
2. **Copying:** copy a review. The admin shows it as used, and on a later visit (reload once) the tap page no longer offers it.
3. **Running out:** copy until no unused reviews are left. The tap page shows used ones as backup, and the client list flags the client.
4. **Add and Delete:** both show up on the tap page after a reload.
5. **Backend stopped:** the tap page still opens at once. Copying still works, and the report is silently lost.
6. **Old client:** its hand-typed reviews appear in the list as unused after the backend restarts.
7. **Public endpoint:** `curl localhost:3001/clients/<code>` shows `reviews` as `{ id, text }`, and `backupReviews` only when fewer than 3 are unused. It has no used flags and no detail fields.

## Risks the user accepts

- **Google's rules:** ready-made reviews still go against Google's review policy, as in the first design. AI writing doesn't change that.
- **Anyone can report copies.** Review ids are in the page, so someone could mark all of a client's reviews used. The page then falls back to used reviews until the admin writes more. It costs nothing.
- **A lost report** (for example, Render taking longer than 300 seconds to wake) leaves that review in rotation.
- **An OpenAI outage** makes the button fail with a message. Nothing else is affected.
- **For a moment after a copy or an admin change,** the next visitor still gets the old page, because it rebuilds in the background.

## Left to the builder

- The exact prompt wording and the `openai` SDK call. Read the installed package's docs for the Responses API and Structured Outputs.
- The exact Mongo update syntax.
- How `unusedCount` is computed.
- UI layout, labels and error texts.
