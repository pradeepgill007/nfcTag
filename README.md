# nfcTag

A monorepo with a Next.js frontend (`frontend/`) and a NestJS API (`backend/`), backed by MongoDB.

## Prerequisites

- Node 26 (`nvm install 26 && nvm use`; the version is pinned in `.nvmrc`)
- Docker Desktop, running

## Quick start

```bash
npm install
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
npm run dev
```

Fill in `frontend/.env.local` (see Configuration). `npm run dev` starts MongoDB in Docker, then runs the API and the web app side by side. Press Ctrl+C to stop both apps. MongoDB keeps running; stop it with `docker compose stop`.

| What     | Where                                                                                 |
| -------- | ------------------------------------------------------------------------------------- |
| Web      | http://localhost:3000                                                                 |
| Admin    | http://localhost:3000/pradeepadmingill (user and password from `frontend/.env.local`) |
| Tap page | `http://localhost:3000/t/<code>`                                                      |
| API      | http://localhost:3001                                                                 |
| MongoDB  | `mongodb://127.0.0.1:27017/nfctag` (Docker container `nfcTag`)                        |

## Scripts

Run these from the repo root:

| Script           | Does                                                  |
| ---------------- | ----------------------------------------------------- |
| `npm run dev`    | Starts MongoDB, the API (watch mode) and the web app  |
| `npm run build`  | Builds both apps (the API must be running, see below) |
| `npm run lint`   | Runs ESLint on the frontend and oxlint on the backend |
| `npm run format` | Formats the repo with Prettier                        |

`npm run build` needs the API running, because the frontend build reads the client list from it.

## Configuration

In development the variables come from `backend/.env` and `frontend/.env.local`; elsewhere, set them as environment variables.

**Backend**

| Variable        | Meaning                                                               |
| --------------- | --------------------------------------------------------------------- |
| `MONGODB_URI`   | MongoDB connection string (local: `mongodb://127.0.0.1:27017/nfctag`) |
| `ADMIN_API_KEY` | Key the API requires for admin calls (local: `dev-admin-key`)         |
| `PORT`          | Optional, default 3001. Render sets it itself                         |

**Frontend**

| Variable         | Meaning                                                                                                                     |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `BACKEND_URL`    | Where the API is (local: `http://localhost:3001`)                                                                           |
| `ADMIN_API_KEY`  | Must equal the backend's `ADMIN_API_KEY` (local: `dev-admin-key`)                                                           |
| `ADMIN_USER`     | You choose it; the browser asks for it at `/pradeepadmingill`                                                               |
| `ADMIN_PASSWORD` | You choose it; the browser asks for it at `/pradeepadmingill`. On Vercel, use a long random one (`openssl rand -base64 24`) |

Vercel sets `VERCEL_PROJECT_PRODUCTION_URL` itself; don't set it.

## Deployment

The frontend goes to Vercel, the API to Render and the database to MongoDB Atlas. Follow [the deploy checklist](docs/deploy-checklist.md).
