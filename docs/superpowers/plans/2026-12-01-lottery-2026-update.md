# Gift Lottery 2026 Update Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Current libraries on Vite, a touch-friendly fleeing button, two new steps (photo frame, Santa delivery game), and a one-command DB reset with an accurate deploy guide.

**Architecture:** Single-page React app (`src/`) served by an Express server (`back/server.js`) that stores the name list and draws in Firebase Realtime Database (`/list`, `/mapped`). Each lottery "step" is one component in `src/steps/` taking `{ onNext }`, registered in `src/steps.ts`. No new runtime dependencies.

**Tech Stack:** React 19, TypeScript, Vite, PrimeReact, TanStack Query 5, Express 5, firebase-admin, Vitest (frontend), Jest (backend, existing).

**Spec:** `docs/superpowers/specs/2026-12-01-lottery-2026-update-design.md`

## Global Constraints

- UI copy is Polish, in the joking tone of the existing steps.
- No new runtime dependencies. Dev dependencies allowed: `vite`, `@vitejs/plugin-react`, `vitest`.
- Vite output dir is `build/` (so `scripts/copy-build.js` and Render are unchanged).
- Node 24 in `.nvmrc` and `engines`.
- Every step must be completable on a phone (touch only, ~375px wide) and on desktop.
- Photos never leave the browser: no fetch/upload of image data.
- Do not commit, push, or switch branches. Do not read or print `.env`. Never run anything against the real Firebase DB except via the confirmation-gated reset script, and never confirm it.
- Tasks 2–5 run in parallel: touch only the files your task lists. `src/steps.ts` belongs to Task 2 (dedupe) and Task 6 (registration) only.

## Review Focus

1. Camera permission denied / no camera / insecure origin → photo step shows the file picker, never a dead end.
2. Touch tap on the fleeing button before jumps are used up → button jumps, step does not advance.
3. Fleeing button near the right/bottom edge on a 375px screen → still fully visible and tappable.
4. Player repeatedly failing the Santa game → obstacles slow after 5 failures; the game is always winnable.
5. Reset script run by accident → nothing is written unless the user types the confirmation.

---

### Task 1: Libraries and Vite migration (runs alone, first)

**Files:**
- Create: `vite.config.ts`, `index.html` (moved from `public/index.html`)
- Modify: `package.json`, `back/package.json`, `tsconfig.json`, `.nvmrc`, `src/index.tsx`, `src/App.tsx`, `src/queries/user.query.ts`, `src/mutations/user.mutation.ts`, `src/react-app-env.d.ts` (→ `src/vite-env.d.ts`), `back/server.js`, `yarn.lock`
- Delete: `src/reportWebVitals.ts`, `src/App.test.tsx`, `src/setupTests.ts`

**Produces:** `yarn dev` (Vite on :3000, proxying `/list`, `/picklist`, `/lottery`, `/test` to `http://localhost:3001`), `yarn build` (Vite → `build/`, then `scripts/copy-build.js`), `yarn test` (`vitest run --passWithNoTests`).

- [ ] **Step 1:** Record the baseline: `yarn install && yarn build` and `cd back && npx jest`. Note what passes before changing anything. (Backend tests need Firebase env; if they cannot run without real credentials, report that and do not point them at the real DB.)
- [ ] **Step 2:** Replace CRA with Vite: add `vite`, `@vitejs/plugin-react`, `vitest`; remove `react-scripts`, `web-vitals`, `request`, `@testing-library/*`, `@types/jest`, `eslintConfig`, `browserslist`, `proxy`; remove `react-transition-group` only if nothing imports it and primereact does not need it as a peer. Scripts: `dev: vite`, `build:frontend: vite build`, `test: vitest run --passWithNoTests`; drop `eject`. `vite.config.ts`: react plugin, `server.port 3000`, the proxy above, `build.outDir 'build'`. Move `index.html` to root, replace `%PUBLIC_URL%` with `/`, add `<script type="module" src="/src/index.tsx">`.
- [ ] **Step 3:** Bump everything else to latest (`yarn up '*'` then fix): `react-query` → `@tanstack/react-query` v5 (object-form `useQuery`/`useMutation`), axios 1.x, primereact/primeicons/primeflex, formik, yup, typescript, `@types/node`, express 5, firebase-admin, dotenv, prettier. Mirror the backend bumps in `back/package.json` and drop `request` there. Set Node 24 in `.nvmrc` and `engines`.
- [ ] **Step 4:** Express 5: the catch-all `app.get('*', …)` in `back/server.js` must become a valid v5 path (`'/{*splat}'`). Delete the `console.log(FIREBASE_SERVICE_ACCOUNT, FIREBASE_DATABASE_URL)` line (it prints the private key).
- [ ] **Step 5:** Verify: `yarn tsc --noEmit` clean, `yarn build` succeeds and `back/public/build/index.html` exists, backend tests match the baseline. Report exact command output, including anything that fails.

### Task 2: Fleeing button on touch

**Files:**
- Create: `src/components/teleport.ts`, `src/components/teleport.test.ts`
- Modify: `src/components/TeleportingButton.tsx`, `src/steps.ts` (remove the duplicated `RUNNING_BUTTON` entry only)

- [ ] **Step 1: Failing test** in `teleport.test.ts`:

```ts
import { randomPosition } from './teleport'
test('button stays fully inside the viewport', () => {
    for (let i = 0; i < 500; i++) {
        const { top, left } = randomPosition({ width: 375, height: 667 }, { width: 80, height: 40 })
        expect(top).toBeGreaterThanOrEqual(0)
        expect(left).toBeGreaterThanOrEqual(0)
        expect(top + 40).toBeLessThanOrEqual(667)
        expect(left + 80).toBeLessThanOrEqual(375)
    }
})
```

- [ ] **Step 2:** `yarn vitest run src/components/teleport.test.ts` → FAIL (module missing).
- [ ] **Step 3:** Implement `randomPosition(viewport: {width:number;height:number}, button: {width:number;height:number}): {top:number;left:number}` (pixels).
- [ ] **Step 4:** `TeleportingButton`: `position: fixed`, pixel coords from `randomPosition(window.inner*, button rect)`; jump on `onMouseEnter` **and** `onPointerDown`; `onClick` calls `onPress` only when `teleportsRemaining === 0`. Start position stays roughly centered.
- [ ] **Step 5:** Test passes; `yarn tsc --noEmit` clean.

### Task 3: Photo frame step

**Files:**
- Create: `src/steps/PhotoFrameStep.tsx`

**Produces:** `export const PhotoFrameStep: FC<IStep>` (`IStep` from `src/interfaces/util.ts`).

- [ ] **Step 1:** Component in a PrimeReact `Card` (see `src/steps/SantaStep.tsx` for house style). On mount call `navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } })` into a `<video autoPlay playsInline muted>`; stop all tracks on unmount and after capture.
- [ ] **Step 2:** Frame: one function `drawFrame(ctx: CanvasRenderingContext2D, w: number, h: number)` drawing a Christmas border in code (red/green border, snow dots, emoji corners 🎄🎅❄️🎁, a Polish caption). The same function draws the live overlay canvas on top of the video and the final composite — no image assets.
- [ ] **Step 3:** Fallback: if `mediaDevices` is missing or `getUserMedia` rejects, show `<input type="file" accept="image/*" capture="user">`; the picked image is drawn cover-fit into the same canvas. The file input is also offered next to the camera as "albo wybierz plik".
- [ ] **Step 4:** "Zrób zdjęcie" → composite (video frame mirrored, then `drawFrame`) → show result with "Pobierz" (`<a download="swiateczne-zdjecie.png">` from `canvas.toDataURL`), "Jeszcze raz", and "Dalej" (`onNext`). "Dalej" is enabled only once a photo exists.
- [ ] **Step 5:** `yarn tsc --noEmit` clean. No network calls with image data.

### Task 4: Santa delivery game step

**Files:**
- Create: `src/steps/santaGame.ts`, `src/steps/santaGame.test.ts`, `src/steps/SantaDeliveryStep.tsx`

**Produces:** `export const SantaDeliveryStep: FC<IStep>`.

- [ ] **Step 1: Failing tests** in `santaGame.test.ts`:

```ts
import { hits, obstacleSpeed } from './santaGame'
test('overlapping boxes collide, separate ones do not', () => {
    expect(hits({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 })).toBe(true)
    expect(hits({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 0, w: 10, h: 10 })).toBe(false)
})
test('obstacles slow down after 5 failures and never stop', () => {
    expect(obstacleSpeed(5)).toBeLessThan(obstacleSpeed(4))
    expect(obstacleSpeed(4)).toBe(obstacleSpeed(0))
    expect(obstacleSpeed(100)).toBeGreaterThan(0)
})
```

- [ ] **Step 2:** `yarn vitest run src/steps/santaGame.test.ts` → FAIL.
- [ ] **Step 3:** Implement `hits(a: Box, b: Box): boolean` and `obstacleSpeed(failures: number): number` (multiplier: `1` below 5 failures, then decreasing, floor `0.3`) in `santaGame.ts`; export `type Box = {x:number;y:number;w:number;h:number}`.
- [ ] **Step 4:** `SantaDeliveryStep`: one `<canvas>` filling the card width (max 480px, 3:4), `touch-action: none`, `requestAnimationFrame` loop cancelled on unmount. Santa (`/santa.png`) with `/gift.png` starts bottom-center; a chimney/house drawn in code at the top; 4 rows of obstacles (`/grinch.jpg`, `/ball.png`) sliding sideways and wrapping, alternating direction. Controls: pointer drag moves Santa toward the pointer; arrow keys move on desktop. Collision uses a hitbox ~70% of the sprite. Hit → Santa back to start, failure count +1, a random Polish taunt shown under the canvas. Reach the chimney → `onNext()`.
- [ ] **Step 5:** Tests pass; `yarn tsc --noEmit` clean.

### Task 5: Reset script and deploy guide

**Files:**
- Create: `scripts/reset-db.js`
- Modify: `package.json` (add script `"reset-db": "node scripts/reset-db.js"` only), `DEPLOYMENT.md`, `render.yaml`, `README.md` (deployment section only)
- Delete: `JSONBIN_SETUP.md`

- [ ] **Step 1:** `scripts/reset-db.js`: `require('dotenv').config()`, init firebase-admin exactly as `back/server.js` does (including the `\\n` → `\n` private-key fix), read `back/public/list.json`, print the DB URL host, the names about to be written and how many existing draws under `/mapped` will be deleted, then require the user to type `RESET` (node `readline`). Only then `db.ref('/list').set(list)` and `db.ref('/mapped').remove()`. Anything else typed → exit 1 with nothing written. Always `process.exit` at the end (firebase keeps the process alive).
- [ ] **Step 2:** `render.yaml`: replace the two `JSONBIN_*` env vars with `FIREBASE_SERVICE_ACCOUNT` and `FIREBASE_DATABASE_URL` (`sync: false`).
- [ ] **Step 3:** Rewrite `DEPLOYMENT.md` (short): env vars, local run, and the yearly routine — edit `back/public/list.json` (`id`, `name`, `groupId`; same `groupId` never draw each other) → `yarn reset-db` → `git push origin master` (Render redeploys) → open the site and check the list without drawing. Note that the camera step needs HTTPS (Render provides it; `localhost` also works). Point README's deployment section at it.
- [ ] **Step 4:** Verify without touching the DB: `node --check scripts/reset-db.js`; run it and answer `no` → exits 1, prints "nothing written". Do not type `RESET`.

### Task 6: Integrate and verify (lead)

**Files:**
- Modify: `src/steps.ts`

- [ ] **Step 1:** Add `PHOTO_FRAME` and `SANTA_DELIVERY` to the `Steps` enum and `allStepComponents`.
- [ ] **Step 2:** `yarn tsc --noEmit`, `yarn test`, `yarn build`, backend tests.
- [ ] **Step 3:** Run `yarn dev` + `yarn dev:server`; click through every step at 375×812 and desktop width without completing a real draw unless the DB is confirmed disposable; check each Review Focus line.
