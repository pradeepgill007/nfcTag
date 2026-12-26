# nfcTag

A monorepo with a Next.js frontend (`frontend/`) and a NestJS API (`backend/`), backed by MongoDB.

## Prerequisites

- Node 26 (`nvm install 26 && nvm use`; the version is pinned in `.nvmrc`)
- Docker Desktop, running

## Quick start

```bash
npm install
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
npm run dev
```

Fill in `frontend/.env`, and `OPENAI_API_KEY` in `backend/.env` (the API won't start without it). `npm run dev` starts MongoDB in Docker, then runs the API and the web app side by side. Press Ctrl+C to stop both apps. MongoDB keeps running; stop it with `docker compose stop`.

| What     | Where                                                          |
| -------- | -------------------------------------------------------------- |
| Web      | http://localhost:3000                                          |
| Tap page | `http://localhost:3000/t/<code>`                               |
| API      | http://localhost:3001                                          |
| MongoDB  | `mongodb://127.0.0.1:27017/nfctag` (Docker container `nfcTag`) |

## Scripts

Run these from the repo root:

| Script           | Does                                                  |
| ---------------- | ----------------------------------------------------- |
| `npm run dev`    | Starts MongoDB, the API (watch mode) and the web app  |
| `npm run build`  | Builds both apps (the API must be running, see below) |
| `npm run lint`   | Runs ESLint on the frontend and oxlint on the backend |
| `npm run format` | Formats the repo with Prettier                        |

`npm run build` needs the API running, because the frontend build reads the client list from it.

## Deployment

The frontend goes to [Cloudflare Workers](docs/cloudflare.md), the API to Render and the database to MongoDB Atlas. Follow [the deploy checklist](docs/deploy-checklist.md).
