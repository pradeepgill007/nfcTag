# Deploy checklist

Do these in order.

## 1. Try it locally first

There are no automated tests, so this walkthrough is the only check before going live.

### Admin and tap page (`npm run dev`)

1. Run `npm run dev`.
2. Open `http://localhost:3000/pradeepadmingill`. It asks for the user and password from `frontend/.env`.
3. Create a client with a logo and 3 buttons. Move one button, then open the client's page and check the order.
4. Edit the client and check the page changes.
5. Save with an `http://` link. The browser itself shows the message (the link field only accepts `https://`), and the typed text stays.
6. Check a save error from the server:
   1. Add a button row with a link but no label, and untick Active.
   2. Save. An error list appears at the top of the form.
   3. The typed text and the unticked Active box are still there.
7. Switch the client off and save. You land on "This page doesn't exist." That is expected: it confirms the page is off. Switch the client back on and save.
8. Pick a logo over 600 KB. `Logo must be 600 KB or smaller` appears, and the file field clears.
9. Add an empty button row, then save. The empty row is gone.
10. Security checks, with the API running:
    1. `curl -s -o /dev/null -w '%{http_code}\n' localhost:3000/pradeepadmingill` prints `401`.
    2. `curl -s -o /dev/null -w '%{http_code}\n' localhost:3001/admin/clients` prints `401`.
    3. The same with `-H 'x-admin-key: wrong'` prints `401`.
    4. This prints a 400 error containing `Button links must start with http:// or https://`. `dev-admin-key` is the backend's key from `backend/.env`; use yours if you changed it.

       `curl -s -H 'x-admin-key: dev-admin-key' -H 'content-type: application/json' -d '{"name":"x","category":"Other","buttons":[{"label":"x","url":"javascript:alert(1)"}]}' localhost:3001/admin/clients`

### Production server (stored page and phones)

The phone check must use the production server. `npm run dev` blocks its assets for any host other than localhost, so the page would not work on a phone and copying would fail for the wrong reason.

1. Stop `npm run dev` with Ctrl+C. It holds port 3000. MongoDB keeps running in Docker.
2. In one terminal, start the API alone: `npm run start:dev -w backend`
3. In another terminal, run: `npm run build -w frontend && npm run start -w frontend`
4. Open `/t/<code>`.
5. In the admin, create a client and add one review: a single unbroken 300-character word. Its page shows it wrapped, with no sideways scrolling.
6. Switch the client off and save. The page says "This page doesn't exist."
7. Switch it back on and save. The page is back.
8. Stored page: stop the API terminal and reload. It must still load at once.
9. Phones, against this same production server: open `http://<Mac's IP>:3000/t/<code>` in iPhone Safari and in Android Chrome.
   - Tap a review and paste it into Notes. Plain `http` exercises the fallback.
   - Check that long text wraps (including the long word) and the page never scrolls sideways.

## 2. Push the repo to GitHub

## 3. Set up Atlas

- Create an M0 cluster and a database user with a strong password.
- Set network access to `0.0.0.0/0`. Render's free plan has no fixed outgoing IPs, so the password is what protects the database.
- In `MONGODB_URI`, put `nfctag` after `.net/` and before `?`, or the data goes into the `test` database: `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/nfctag?retryWrites=true&w=majority`

## 4. Set up Render

A web service from the repo root.

- Build command: `npm ci --include=dev && npm run build -w backend`
- Start command: `npm run start:prod -w backend`
- Environment: `MONGODB_URI`, `ADMIN_API_KEY` from `openssl rand -hex 32`, and `OPENAI_API_KEY` (below).
- Node comes from `.nvmrc`.

### The OpenAI key

- In the OpenAI dashboard, create it as **Restricted**, with only **Responses** (`/v1/responses`) set to **Write**. Everything else stays off.
- The account needs paid credit, because `gpt-6-luna` isn't on the free tier. Set a monthly budget on the project.
- It goes only on Render (and in `backend/.env` locally), never on Vercel.

## 5. Set up Vercel

- Root Directory: `frontend`.
- Environment:
  - `BACKEND_URL`: the Render URL.
  - `ADMIN_API_KEY`: the same value as on Render.
  - `ADMIN_USER` and `ADMIN_PASSWORD`. Make the password long and random, for example from `openssl rand -base64 24`. The admin path appears in Next's public build files, so the password is the only lock.
- Keep "Automatically expose System Environment Variables" on. The admin's tag links use `VERCEL_PROJECT_PRODUCTION_URL`.

## 6. Before every frontend deploy, including each push to `main`

- Open the Render URL and wait for any answer. The build reads the client list from the backend, and it fails if Render is still waking up.
- A failed build leaves the last good deployment live, so just redeploy.
- When a release changes what the backend sends, as the AI reviews release does, Render must go live first:
  1. Vercel starts building the moment you push, against the old backend. Cancel that build in Vercel's Deployments tab.
  2. Wait until Render shows the new deploy as live.
  3. Redeploy on Vercel.
  4. Don't save any client until the redeploy is done. A save in between re-renders the page with the old frontend against the new backend, and breaks it.

## 7. Do the live check before writing any tag

- Create a client, wait more than 15 minutes, then open `/t/<code>` on a phone. It must load at once.
- Edit the client and repeat, then switch it off and back on, checking the page each time.
- Check the plans on that client, with one real tag that isn't locked yet:
  1. Pick **Straight to Google** and save. You land on Google, because that's where a tap goes now. Tap the tag: Google's review page opens.
  2. Pick **Page without reviews** and save. Tap again with the same phone: the page opens, with the buttons and no reviews.
  3. Pick the plan the shop pays for and save.
- Use the admin only on the production domain (`https://<project>.vercel.app/pradeepadmingill`), not a preview or deployment URL, so saves refresh the live pages.
- `curl -s -o /dev/null -w '%{http_code}\n' https://<project>.vercel.app/%70radeepadmingill` prints `401` or `404`, never `200`.
- With Render asleep, open the admin too. It shows `Loading… the backend can take up to a minute to wake up.`, and then the list.

## 8. Write the tags

Use NFC Tools to write the admin's tag link for each client onto that client's tags.
