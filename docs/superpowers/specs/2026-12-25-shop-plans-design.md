# nfcTag: a plan per shop — design

**Date:** 2026-12-25 · **Status:** approved 2026-12-25 · **Size:** small change

Builds on `2026-12-21-tap-to-review-design.md` and `2026-12-22-ai-reviews-design.md`.

## Intent

The user sells three monthly plans: €15 for a tag that goes straight to the shop's Google review page, €25 for the shop's page without reviews, and €35 for the page with them. The app only had the last one. This change lets the user set each shop's plan in the admin.

## Goals

- Each client has one plan, picked in the admin form:
  - **Straight to Google (€15):** a tap opens the shop's Google review page, with no page of ours in between.
  - **Page without reviews (€25):** logo, name and buttons.
  - **Page with reviews (€35):** the page as it was before this change.
- The admin client list shows each client's plan.
- Every plan uses the same tag link, `/t/<code>`, so a shop can change plan without a new tag.

## Non-goals

- The €35 plan's writing help, where the customer answers questions first. The user will build that later.
- A separate `/redirect/<code>` address. `/t/<code>` already decides where a tap goes, so a second address would only add a hop.
- Billing, contract dates, or plans that change by themselves.

## Anti-goals

- A tap that waits for the sleeping backend, on any plan.
- A phone that remembers the jump to Google after the shop has moved to another plan.
- Reviews of a €15 or €25 shop in the page's HTML or in the public endpoint.
- Losing a shop's reviews when its plan changes.

## Constraints

- No tests, by the user's rule. Verify with `npm run build` and `npm run lint`. No commits unless the user asks.
- The user writes and locks the first tags on 2026-12-26. A locked tag can't be changed.

## Approaches

How the user sets the plan:

1. **One choice of three. Picked by the user.** Moving a shop to another plan is one click, and the client list can show the plan by name.
2. **Two checkboxes, "Straight to Google" and "Hide reviews".** The user's first idea. Moving a shop from €15 to €25 takes two changes. Forget one, and a €25 shop shows the €35 reviews.

How a tap gets to Google:

1. **The stored page is a redirect (307). Picked (my call).** Next.js stores it like any other tap page, so it's served without the backend. Browsers don't remember a 307, so a new plan counts from the next tap.
2. **The Google link written on the tag itself.** One hop less, but a locked tag could never move to another plan.
3. **A permanent redirect (308).** Phones remember it, so earlier visitors would still land on Google after the shop moved to €25.
4. **A page that jumps with JavaScript.** The customer sees an empty page first.

## Design

### Backend

- **`client.schema.ts`:** `plan` is `google`, `page` or `reviews`, checked against that list. The default is `reviews`.
- **`clients.service.ts`:**
  - `plan` joins the saved fields, the client list and both responses.
  - The public endpoint sends reviews only on the `reviews` plan. On the other plans they stay in the database, and they're back when the shop moves to €35.

### Tap page

- On the `google` plan, `/t/<code>` redirects to the shop's first Google button. There's no separate field for the link (my call), because every shop already has that button and two links could drift apart.
- If that button is missing anyway, the normal page shows, so a tap is never a dead end.
- `getPublicClient` now fetches with `cache: 'no-store'`. The page itself is stored exactly as before. Without this, a local build also keeps the backend's answers in `.next/cache` for 15 minutes, so a rebuild right after a plan change showed the old plan. A build with Vercel's build flag didn't do this.

### Admin (frontend)

- **`lib/plans.ts`** (new): the three plans and their labels. The prices appear only there.
- **`client-form.tsx`:** three radio buttons above Theme. The preview follows the plan. On the `google` plan it's replaced by the address a tap opens.
- **`actions.ts`:** refuses to save the `google` plan without a Google button.
- **`page.tsx` (client list):** shows the plan. The unused review count appears only on the `reviews` plan.
- **`[code]/page.tsx`:** the reviews panel appears only on the `reviews` plan.
- Saving still opens the tap page, so saving a €15 shop ends on Google. That's what a customer gets too.

### Existing clients

- They have no plan stored, which counts as `reviews`. Nothing changes for them until the user picks another plan.
- New clients start on `reviews` too. They have no reviews until the user writes some, so a forgotten plan looks like the €25 page.

### Deploying

- Render and Vercel can go live in either order, because a missing plan means the page as it was.
- Set plans only once both are live. The old backend ignores a plan without showing an error.

## Verification

Run `npm run build` and `npm run lint`. Both must pass, and the tap page must still build as static.

The user then checks the plans on the live site with one real tag, before locking any. The steps are in section 7 of `docs/deploy-checklist.md`.
