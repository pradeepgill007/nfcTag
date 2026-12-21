# nfcTag Monorepo Setup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One npm-workspaces repo with a Next.js 16.5.3 frontend and a NestJS 12 backend connected through Mongoose to MongoDB 9 running in Docker. `npm run dev` from the root starts all three.

**Architecture:** Each app comes from its own official scaffold: create-next-app 16.5.3 and `nest new` from @nestjs/cli 12. A root `package.json` ties them together as npm workspaces, with one lockfile and one git repo. A root `compose.yaml` runs MongoDB. The backend reads only `MONGODB_URI` (from `backend/.env` in development and from real environment variables on Render).

**Tech Stack:** Node (current 24.3; `.nvmrc` pins 26), npm workspaces, concurrently 10, Prettier 3, Next.js 16.5.3 / React 19.3, NestJS 12 (ESM, Vitest, oxlint), Mongoose 9 with @nestjs/mongoose 12, MongoDB 9 in Docker.

**Spec:** `docs/superpowers/specs/2026-12-21-monorepo-setup-design.md`

## Global Constraints

- Work only inside `/Users/pradeep/Desktop/pp/nfcTag`. Don't read or reference other projects in `~/Desktop/pp`.
- **Do not install Node or change nvm defaults.** Run everything on the current `node` (24.3). `EBADENGINE` warnings from the Nest packages are expected.
- Versions: `create-next-app@16.5.3`, `@nestjs/cli@12.0.15`, `@nestjs/mongoose@^12.0.2`, `mongoose@^9.13.6`, image `mongo:9`, `concurrently@^10.1.0`, `prettier@^3.10.3`.
- Workspaces: `["frontend", "backend"]`, with package names `frontend` and `backend`. There is a single `package-lock.json` at the root and a single git repo at the root (`main` branch).
- Ports: web 3000 (Next.js default), API `process.env.PORT ?? 3001`.
- `MONGODB_URI=mongodb://127.0.0.1:27017/nfctag`. The container is named `nfcTag`, bound to `127.0.0.1:27017`, with volume `mongo-data`.
- Prettier config (root): `{ "singleQuote": true, "trailingComma": "all" }`.
- **No git commits.** The user hasn't asked for any. Leave the work uncommitted.

## Review Focus

1. **`MONGODB_URI` missing or empty.** The API must refuse to start with `MONGODB_URI is not set` instead of a Mongoose stack trace. Unit test in Task 2.
2. **Fresh clone with no `backend/.env`.** Starting the backend must exit non-zero with output that names `.env`, not hang. Check in Task 3.
3. **Production start on Render, with environment variables only and no `.env`.** `start:prod` must boot and serve. Check in Task 2.
4. **Ctrl+C on `npm run dev`.** Both dev servers must exit, leaving ports 3000 and 3001 free. Check in Task 3.
5. **Secrets.** `backend/.env` must be git-ignored while `backend/.env.example` is not. Check in Task 3.

---

### Task 1: Workspace skeleton with both scaffolds

**Files:**

- Generate: `frontend/**` (create-next-app), `backend/**` (nest new)
- Create: `package.json`, `.nvmrc`, `.gitignore`, `.gitattributes`, `.prettierrc`
- Modify: `frontend/package.json`, `backend/package.json`
- Delete: `frontend/.gitignore`, `frontend/README.md`, `backend/README.md`, `backend/.prettierrc`, `backend/.gitattributes`

**Interfaces:**

- Produces: root scripts `build`, `lint`, `test`, `format`; workspaces named `frontend` and `backend`, which later tasks target with `-w`.

- [ ] **Step 1: `git init -b main`** at the root.
- [ ] **Step 2: Scaffold the frontend.**
      Run: `npx -y create-next-app@16.5.3 frontend --ts --app --src-dir --tailwind --eslint --import-alias "@/*" --use-npm --skip-install --disable-git --no-agent-feedback --yes`
      Expected: `frontend/package.json` contains `"next": "16.5.3"`.
- [ ] **Step 3: Scaffold the backend.**
      Run: `npx -y @nestjs/cli@12.0.15 new backend --directory backend --skip-git --skip-install -p npm --no-interactive --no-observe --skip-skills`
      Expected: `backend/package.json` has `"type": "module"` and `@nestjs/core` at `^12`. If the CLI refuses the existing empty folder, `rmdir backend` and rerun.
- [ ] **Step 4: Root files.**
  - `package.json`: `name: "nfctag"`, `private: true`, `workspaces: ["frontend", "backend"]`, and these scripts: `build`: `npm run build --workspaces`, `lint`: `npm run lint --workspaces --if-present`, `test`: `npm run test --workspaces --if-present`, `format`: `prettier --write .`
  - `.nvmrc` contains `26`. `.gitattributes` contains `* text=auto eol=lf`. `.prettierrc` uses the config from Global Constraints.
  - `.gitignore` merges both scaffolds: `node_modules/`, `dist/`, `.next/`, `out/`, `build/`, `coverage/`, `*.tsbuildinfo`, `next-env.d.ts`, `.env*` then `!.env.example`, `.DS_Store`, `*.pem`, `.vercel`, `npm-debug.log*`.
  - Delete the five files listed under Files.
- [ ] **Step 5: Trim the package manifests.** Set `frontend/package.json` name to `frontend`. Set `backend/package.json` name to `backend`, and remove the `deploy` and `format` scripts and the `@nestjs/mau` and `prettier` devDependencies.
- [ ] **Step 6: Install.**
      Run: `npm install -D prettier@^3.10.3` at the root (this installs every workspace).
      Expected: `package-lock.json` exists at the root only. `ls frontend/package-lock.json backend/package-lock.json` reports that neither exists.
- [ ] **Step 7: Verify.**
      Run: `npm run build && npm run lint && npm test`
      Expected: `next build` succeeds without a "multiple lockfiles" warning, `nest build` produces `backend/dist/main.js`, both linters exit 0, and Vitest passes `src/app.controller.spec.ts`.

### Task 2: MongoDB through Mongoose

**Files:**

- Create: `compose.yaml`, `backend/.env.example`, `backend/src/app.module.spec.ts`
- Modify: `backend/src/app.module.ts`, `backend/src/main.ts`, `backend/package.json`, `backend/vitest.config.e2e.ts`, `backend/test/app.e2e-spec.ts`
- Local only (git-ignored): `backend/.env`

**Interfaces:**

- Consumes: workspace `backend` from Task 1.
- Produces: `docker compose up -d` starts container `nfcTag`. The backend scripts `start`, `start:dev` and `start:debug` load `backend/.env`. `start:prod` is `node dist/main` and loads no file.

- [ ] **Step 1: Write the failing tests.**
      `backend/src/app.module.spec.ts`:
  ```ts
  describe('AppModule', () => {
    afterEach(() => vi.unstubAllEnvs());

    it('refuses to load without MONGODB_URI', async () => {
      vi.stubEnv('MONGODB_URI', '');
      vi.resetModules();
      await expect(import('./app.module.js')).rejects.toThrow(
        'MONGODB_URI is not set',
      );
    });
  });
  ```
  In `backend/test/app.e2e-spec.ts`, add:
  ```ts
  it('connects to MongoDB', () => {
    expect(app.get<Connection>(getConnectionToken()).readyState).toBe(1);
  });
  ```
  (`getConnectionToken` comes from `@nestjs/mongoose`, `Connection` from `mongoose`.)
- [ ] **Step 2: Run them and watch them fail.**
      Run: `npm test -w backend`. Expected: FAIL, because the promise resolves instead of rejecting.
      Run: `npm run test:e2e -w backend`. Expected: FAIL, because `@nestjs/mongoose` can't be resolved.
- [ ] **Step 3: Implement.**
  - `npm install @nestjs/mongoose@^12.0.2 mongoose@^9.13.6 -w backend`
  - `backend/src/app.module.ts`: in module scope, if `process.env.MONGODB_URI` is falsy, throw `new Error('MONGODB_URI is not set: copy backend/.env.example to backend/.env')`. Otherwise add `MongooseModule.forRoot(uri)` to `imports`.
  - `backend/src/main.ts`: change the default port to `process.env.PORT ?? 3001`.
  - `backend/package.json`: append `--env-file .env` to `start`, `start:dev` and `start:debug`. Leave `start:prod` unchanged.
  - `backend/vitest.config.e2e.ts`: `test.env = loadEnv('test', process.cwd(), '')`, with `loadEnv` imported from `vite`.
  - `compose.yaml`: service `mongo` with `image: mongo:9`, `container_name: nfcTag`, `ports: ["127.0.0.1:27017:27017"]` and `mongo-data:/data/db`. Declare the top-level volume `mongo-data`.
  - `backend/.env.example`: `MONGODB_URI=mongodb://127.0.0.1:27017/nfctag`. Then `cp backend/.env.example backend/.env`.
- [ ] **Step 4: Start MongoDB.**
      Run: `docker compose up -d && docker ps --filter name=nfcTag --format '{{.Names}} {{.Image}} {{.Ports}}'`
      Expected: `nfcTag mongo:9 127.0.0.1:27017->27017/tcp`
- [ ] **Step 5: Run the tests and watch them pass.**
      Run: `npm test -w backend && npm run test:e2e -w backend`
      Expected: PASS. The unit run covers 2 files and the e2e run covers 2 tests (`/ (GET)` and `connects to MongoDB`).
- [ ] **Step 6: Check a Render-style start (Review Focus 3).**
      Run: `npm run build -w backend`, then from `backend/` run `MONGODB_URI=mongodb://127.0.0.1:27017/nfctag PORT=3101 node dist/main` in the background, then `curl -s localhost:3101`.
      Expected: `Hello World!`. Stop the server afterwards.
      Run: `cd backend && env -u MONGODB_URI node dist/main`
      Expected: exits non-zero with `MONGODB_URI is not set`.

### Task 3: One-command dev, docs and final pass

**Files:**

- Modify: `package.json` (root)
- Create: `README.md`

**Interfaces:**

- Consumes: the root scripts from Task 1, and `compose.yaml` and `start:dev` from Task 2.

- [ ] **Step 1: The dev command.**
      Run: `npm install -D concurrently@^10.1.0`. Add the root scripts `predev`: `docker compose up -d` and `dev`: `concurrently -k -n api,web -c blue,magenta "npm run start:dev -w backend" "npm run dev -w frontend"`.
- [ ] **Step 2: `README.md`.** Keep it short. Cover:
  - Prerequisites: Node 26 (`nvm install 26 && nvm use`) and Docker Desktop.
  - Quick start: `npm install`, `cp backend/.env.example backend/.env`, `npm run dev`.
  - URLs: web on :3000, API on :3001, and MongoDB at `mongodb://127.0.0.1:27017/nfctag` in container `nfcTag`.
  - Scripts: `build`, `lint`, `test`, `npm run test:e2e -w backend`, `format`, and stopping the database with `docker compose stop`.
  - A pointer to the spec for the deploy notes (Vercel, Render, Atlas).
- [ ] **Step 3: Format once.**
      Record `shasum frontend/AGENTS.md`, then run `npm run format`, then `npm run lint && npm run build && npm test`.
      Expected: everything passes. If `next dev` in Step 4 rewrites a reformatted `frontend/AGENTS.md`, add `AGENTS.md` to a root `.prettierignore` and run the format again.
- [ ] **Step 4: Check the whole stack in dev (Review Focus 4).**
      Run `npm run dev` in the background and wait for both Nest's "successfully started" and Next's "Ready" messages.
      Run: `curl -s localhost:3001` and `curl -s -o /dev/null -w '%{http_code}' localhost:3000`
      Expected: `Hello World!` and `200`. The api log shows no Mongo connection errors.
      Then send SIGINT to the dev process and run `lsof -nP -iTCP:3000 -iTCP:3001 -sTCP:LISTEN`. Expected: no output.
- [ ] **Step 5: Check the missing-`.env` case (Review Focus 2).**
      Move `backend/.env` aside, run `npm run start -w backend`, then move it back.
      Expected: exits non-zero with output that names `.env`.
- [ ] **Step 6: Check secrets and layout (Review Focus 5).**
      Run: `git check-ignore backend/.env` (expected: prints the path), then `git check-ignore backend/.env.example` (expected: no output, exit 1), then `git status --short`.
      Expected: no `.env`, `node_modules` or build output is listed.
