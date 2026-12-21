# nfcTag monorepo setup — design

**Date:** 2026-12-21 · **Status:** approved 2026-12-21 · **Size:** small change

**Update 2026-12-21:** at the user's request, the test setup was removed from the backend: Vitest, the spec and e2e files, the test scripts and the test packages. The frontend never had one. Mentions of tests below are historical.

## Intent

One repo for nfcTag that holds a Next.js frontend and a NestJS backend backed by MongoDB. Both apps install, run, build, lint and test from the root. NFC features are deferred. In local development MongoDB runs in Docker. Later the frontend deploys to Vercel, the backend to Render and the database to MongoDB Atlas, and nothing in this setup may block that.

## Goals

- One `npm install`, one lockfile and one git repo, all at the root.
- `npm run dev` starts MongoDB in Docker, the API on port 3001 and the web app on port 3000.
- The backend connects through Mongoose using only `MONGODB_URI`, so switching between local Docker and Atlas needs no code change.
- Latest stable versions: Next.js 16.5.3 (App Router, TypeScript), NestJS 12.x (TypeScript), Mongoose 9.x with `@nestjs/mongoose` 12.x, and MongoDB 9.

## Non-goals

- NFC features.
- Domain models or endpoints beyond what the scaffolds generate.
- Calls from the frontend to the backend.
- Deploy files (`vercel.json`, `render.yaml`), CI and Dockerfiles for the apps.
- Auth.
- A shared types package. Add one with the first type both apps use.

## Anti-goals

- Nested git repos or a lockfile per app.
- Config that only works on localhost, such as hard-coded URIs or ports.
- Holding back versions to avoid tooling friction.

## Constraints

- The Nest 12 CLI needs Node 24.15 or later. The installed versions (24.3 from Homebrew, 24.13 under nvm) are too old. The user will install Node 26 LTS themselves; the builder must not install Node. The project pins 26 in `.nvmrc`: Node 26 is Vercel's default, and Render reads `.nvmrc` from the repo root. Until Node 26 is installed, setup runs on the current Node 24.3 and the Nest packages print engine warnings.
- Docker Desktop must be running for local development.
- Render sets `PORT`, so the API listens on `process.env.PORT ?? 3001`.

## Approaches

**Where MongoDB runs in development.** The user picked Docker.

- Docker Compose (picked). The image version is pinned in the repo, there's nothing to sign up for, and it works offline. Docker Desktop must be running.
- Atlas for development too. Closest to production, but it needs an account, an internet connection and a secret for each developer. Atlas is used for production instead.
- Homebrew `mongod`. No Docker needed, but each machine runs whatever version it installed.

**Library for MongoDB.** The user picked Mongoose through `@nestjs/mongoose`, Nest's official integration. Prisma wasn't an option in any case: Prisma 7 doesn't support MongoDB.

**Workspace tooling.** My call: npm workspaces plus `concurrently`.

- npm workspaces (picked). It ships with Node, Vercel and Render both support it, and it's enough for two apps.
- pnpm workspaces. Stricter dependency handling and faster installs, but it's one more tool with no real gain at this size.
- Turborepo or Nx. Task caching and dependency graphs pay off with many packages, but they're more than two apps need.
- `concurrently` runs the two dev servers. In an npm script, starting them with the shell's `&` would leave them running after Ctrl+C.

## Design

```
nfcTag/
├── package.json        # private; workspaces ["frontend", "backend"]; root scripts
├── package-lock.json
├── .nvmrc              # 26
├── .gitignore          # merged from both scaffolds; ignores .env* except .env.example
├── .gitattributes      # moved up from backend/ (* text=auto eol=lf)
├── .prettierrc         # moved up from backend/ (singleQuote, trailingComma all)
├── compose.yaml        # mongo:9, container_name nfcTag, 127.0.0.1:27017, named volume mongo-data
├── README.md           # prerequisites and quick start
├── frontend/           # create-next-app 16.5.3
└── backend/            # nest new, @nestjs/cli 12
```

**Root scripts** (root devDependencies: `concurrently`, `prettier`)

| Script   | What it does                                                                                                                                |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `predev` | `docker compose up -d`                                                                                                                      |
| `dev`    | `concurrently` runs `npm run start:dev -w backend` and `npm run dev -w frontend`, labeled `api` and `web`, and stops both when either exits |
| `build`  | `npm run build --workspaces`                                                                                                                |
| `lint`   | `npm run lint --workspaces --if-present`                                                                                                    |
| `test`   | `npm run test --workspaces --if-present`                                                                                                    |
| `format` | `prettier --write .`                                                                                                                        |

**frontend/**: run create-next-app 16.5.3 with `--ts --app --src-dir --tailwind --eslint --import-alias "@/*" --use-npm --skip-install --disable-git --no-agent-feedback --yes`. This keeps its defaults: Turbopack, `cacheComponents` and `AGENTS.md`. Then:

- Rename the package to `frontend`.
- Delete its `.gitignore` (the root one covers it) and its boilerplate README.

**backend/**: run `nest new` with `--skip-git --skip-install -p npm --no-interactive --no-observe --skip-skills`. This keeps its defaults: ES modules, Vitest and oxlint. Then:

- Rename the package to `backend`.
- Remove `@nestjs/mau` and the `deploy` script. Those are for Nest's own hosting, and this project deploys to Render.
- Remove the `format` script and the `prettier` devDependency, which the root now provides.
- Add `@nestjs/mongoose` and `mongoose`.
- `start`, `start:dev` and `start:debug` load `.env` through the Nest CLI's `--env-file .env`. `start:prod` stays `node dist/main`, because Render sets the environment variables itself.
- `src/main.ts`: change the default port to 3001.
- `src/app.module.ts`: add `MongooseModule.forRoot(uri)`. If `MONGODB_URI` is missing, the app throws at startup with a message that points to `.env.example`.
- `.env.example`: `MONGODB_URI=mongodb://127.0.0.1:27017/nfctag`. It uses 127.0.0.1 rather than localhost, so the connection doesn't try IPv6 first against a container that is only bound to IPv4.
- `vitest.config.e2e.ts` loads `.env` with Vite's `loadEnv`, so the e2e test starts the real `AppModule` against MongoDB. That test is the check that the database connection works.
- Delete the boilerplate README.

## Done when

- `npm run dev` shows the API connected to MongoDB, `curl localhost:3001` returns `Hello World!`, and `localhost:3000` serves the Next.js page.
- The root `build`, `lint` and `test` scripts pass.
- The backend e2e test passes with Docker running.
- `npm run start:prod -w backend` starts with environment variables only and no `.env` file, the way Render will run it.

## Later (not built now)

- **Frontend-to-backend calls:** Vercel and Render are different sites. Proxy calls through Next.js rewrites (`/api/*` to `API_URL`) so the browser stays on one origin. That avoids CORS, and cookies will keep working once auth exists.
- **Render:** build with `npm ci && npm run build -w backend`, start with `npm run start:prod -w backend`, and set `MONGODB_URI`. Atlas's IP access list must allow Render.
- **Vercel:** set the Root Directory to `frontend`.
- Once the Atlas cluster exists, match the Mongo major version in `compose.yaml` to it.

## Left to the builder

- The exact `concurrently` flags.
- A `.prettierignore` entry for `AGENTS.md`, needed only if formatting conflicts with `next dev` regenerating it.
- Keeping each scaffold's own TypeScript and `@types/node` ranges unless they conflict.
