# Gift lottery — 2026 update (design)

## Why

Yearly refresh of the family gift lottery: current libraries, a phone-friendly
fleeing button, two new joke steps, and a reset/deploy routine that doesn't
have to be rediscovered every December.

## Goals

1. Libraries current, app builds and runs, backend tests pass.
2. Fleeing "Tak" button works on touch screens.
3. New step: Christmas photo frame (camera or file).
4. New step: Santa delivery mini-game.
5. One-command DB reset and an accurate deploy/reset guide.

Non-goals: redesign, new backend features, uploading or storing photos,
auth, i18n. Anti-goal: any step a phone user cannot finish — everyone must be
able to reach their result.

## Approaches

- **Build tool.** (a) Stay on Create React App and bump around it — abandoned,
  blocks TypeScript/React tooling updates. (b) **Move to Vite** — small app, no
  CRA-specific features in use. (c) Next.js — pointless for a single screen.
  Picked (b).
- **Photo.** (a) **Stays on device** — chosen by Maciej. (b) Upload to Firebase
  Storage — rejected: backend work plus storing family photos.
- **Game.** (a) **Plain canvas + requestAnimationFrame**. (b) A game library
  (Phaser/Kaboom) — a dependency for 150 lines of logic. Picked (a).

## Design

### 1. Libraries (my calls)

- CRA → Vite (`@vitejs/plugin-react`), `index.html` to root, dev proxy to
  `:3001` for `/list`, `/picklist`, `/lottery`. Vite output dir stays `build/`
  so `scripts/copy-build.js` and Render need no change.
- `react-query` 3 → `@tanstack/react-query` 5; latest axios, primereact,
  primeicons, primeflex, formik, yup, typescript, Express 5, firebase-admin,
  dotenv.
- Remove: `react-scripts`, `request` (deprecated, unused), `web-vitals` +
  `reportWebVitals.ts`, the placeholder `App.test.tsx` and testing-library
  packages, `react-transition-group` if nothing imports it.
- Node 20 → 24 in `.nvmrc` and `engines`.
- Remove the `console.log` at `back/server.js:18` that prints the Firebase
  service-account key into the Render logs.
- Check: `yarn build`, `cd back && yarn test`, full click-through locally.

### 2. Fleeing button

`TeleportingButton`: also jump on `onPointerDown` for touch, and ignore the
click while jumps remain, so a phone user has to chase it 10 times like a
mouse user. Clamp the position so the button is always fully on screen.
Remove the duplicate `RUNNING_BUTTON` entry in `steps.ts` (the step currently
appears twice per run).

### 3. Photo frame step — `src/steps/PhotoFrameStep.tsx`

- Live camera preview via `getUserMedia` (front camera), with a Christmas
  frame drawn over it. Frame is drawn in code (border, snow, emoji) — no new
  image asset.
- Fallback when the camera is refused or missing:
  `<input type="file" accept="image/*" capture="user">`.
- "Zrób zdjęcie" composes photo + frame on a canvas and shows the result with
  "Pobierz" (download) and "Dalej". The photo never leaves the browser and is
  gone after the step.
- The step can always be passed once any photo is taken or picked.

### 4. Santa delivery game — `src/steps/SantaDeliveryStep.tsx`

- One canvas sized to the card. Santa (`santa.png`) starts at the bottom
  carrying `gift.png`; a house/chimney is at the top. Grinches (`grinch.jpg`)
  and snowballs (`ball.png`) slide across in rows.
- Controls: drag/touch to steer, arrow keys on desktop.
- Hit an obstacle → back to the start with a taunt. Reach the chimney →
  `onNext()`.
- Tuned easy: after 5 failures obstacles slow down, so nobody gets stuck.

Both new steps join the shuffled middle in `steps.ts`.

### 5. Reset and deploy

- `scripts/reset-db.js` (`yarn reset-db`): reads `.env`, writes
  `back/public/list.json` to `/list`, removes `/mapped`. Prints what it will
  wipe and asks for confirmation.
- Replace `DEPLOYMENT.md` + `JSONBIN_SETUP.md` with one short guide and fix
  `render.yaml` env vars (`FIREBASE_SERVICE_ACCOUNT`, `FIREBASE_DATABASE_URL`
  instead of the JSONBin ones). Yearly routine:
  1. Edit `back/public/list.json` (`id`, `name`, `groupId`; same `groupId` =
     never draw each other).
  2. `yarn reset-db`.
  3. `git push origin master` → Render redeploys.
  4. Open the site, check the name list, do not draw.

## How the work is split

Cheaper agents do the building; I review each diff and run the checks.

1. Library update + Vite migration — first, alone (touches everything).
2. Then in parallel, each in its own files: fleeing button · photo step ·
   Santa game · reset script and docs.
3. I register the two new steps in `steps.ts`, build, run backend tests, and
   click through at phone and desktop width in the browser.

## Left to the builder

Exact frame artwork, game speeds and taunt texts (Polish, in the tone of the
existing steps).
