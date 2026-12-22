# nfcTag: client details for AI reviews — design

**Date:** 2026-12-22 · **Status:** approved 2026-12-22 · **Size:** small change

Builds on `2026-12-21-tap-to-review-design.md`.

## Intent

The user plans to have an AI write each client's review texts later. To write good reviews, the AI needs to know more about a business than its name. This change only stores that information. The AI part comes later, in its own design.

## Goals

- Each client gets four new fields, set in the admin form:
  - **Category:** picked from a fixed list. Required.
  - **Sub category:** free text, optional, up to 60 characters (for example "Turkish supermarket").
  - **Location:** free text, optional, up to 100 characters (for example "Berlin-Kreuzberg").
  - **Notes for AI:** free text, optional, up to 1000 characters: specialties, what customers like, anything else the AI should know.
- The admin client list shows each client's category and sub category.

## Non-goals

- Writing reviews with AI. That design must still settle when the AI writes them: once in the admin, as a batch shuffled per visit, or fresh on every tap.
- Showing the new fields on the tap page.
- Filtering or grouping the admin list by category.
- A structured address (street, postcode, city).

## Anti-goals

- Any change to how fast the tap page loads.
- The new-client page waiting on the sleeping backend.
- A category that isn't on the list getting saved.

## Constraints

- No tests, by the user's choice. Verify with `npm run build` and `npm run lint`. The user checks the admin by hand.
- `client.schema.ts` and `client-form.tsx` have uncommitted edits (http:// button links). Build on them.

## Approaches

Where the fixed category list lives:

1. **In both apps. Picked (my call; the user left the how to me).** The backend schema checks the category against the list, and the admin form keeps its own copy for the dropdown. The client types are already written out in both apps the same way. If the two lists drift apart, saving fails with a clear error and no bad data is stored.
2. **The backend sends the list to the form.** One copy, but the new-client page would wait up to a minute for the sleeping backend. Today it opens at once.
3. **A shared package both apps import.** One copy, but it needs new build setup in both apps for about 25 names.
4. **Dropped: the list only in the form.** It skips the backend check, which is the app's guard on saved data.

## Design

### Category list (my proposal; the user can edit it)

The dropdown shows these groups. Only the category name is stored.

- **Food & drink:** Restaurant, Döner & Imbiss, Pizzeria, Café, Bakery, Ice cream parlour, Bar & pub
- **Shops:** Flower shop, Späti & kiosk, Grocery & supermarket, Butcher, Clothing store, Phone shop & repair, Optician
- **Beauty & care:** Hairdresser, Barber, Beauty salon, Nail salon, Massage & wellness, Tattoo studio
- **Services:** Gym, Car repair, Tailor & dry cleaning, Driving school, Hotel & guesthouse
- **Other**

### Backend

- **`client.schema.ts`:**
  - Export the flat list as `CATEGORIES`.
  - Add the new fields to the schema and to the `Client` interface:
    - `category`: string, required, `enum: CATEGORIES`
    - `subCategory`: string, trim, max 60
    - `location`: string, trim, max 100
    - `aiNotes`: string, trim, max 1000
- **`clients.service.ts`:**
  - Add the four fields to `ClientApi`, `ClientInput` and `FIELDS`.
  - `toApi` returns the four fields, and `list()` also returns `category` and `subCategory`. A missing value comes back as `''`.
- **Public endpoint:** `GET /clients/:code` needs no key, so anyone who knows the backend's address and a tag's code can read its response.
  - It keeps returning only what the tap page needs (code, name, reviews, buttons, logo and active).
  - `findActive` drops the four new fields, and the frontend's `getPublicClient` return type leaves them out.
  - The admin endpoints, behind `x-admin-key`, return everything.
  - My call, changed after the user asked what the public endpoint exposes. The tap page doesn't need the fields, and the notes may hold things that shouldn't be public.

### Admin (frontend)

- **`lib/clients.ts`:** add the fields to `Client`, `ClientSummary` and `ClientInput`.
- **`lib/categories.ts`** (new): the grouped list for the dropdown.
- **`client-form.tsx`:** add these fields right under Name, in this order:
  - A required Category `<select>` with `<optgroup>`s, and an empty "Pick a category" option first.
  - Sub category: a single-line text input (`maxLength` 60).
  - Location: a single-line text input (`maxLength` 100).
  - Notes for AI: a multi-line textarea (`maxLength` 1000).

  They're controlled like the other fields.
- **`actions.ts`:** reads the four fields with `text()` into `ClientInput`.
- **`page.tsx` (client list):** each row shows `Category › Sub category`, or just the category when there's no sub category. Old clients without a category show nothing there.

### Existing clients

- They keep working unchanged. The tap page never reads the new fields.
- The next time the user edits one, the form makes them pick a category before saving.
- Renaming or removing a category later means clients that hold the old name must pick again on their next edit.

## Left to the builder

Labels, placeholders, error message wording and layout details.
