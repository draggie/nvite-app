# Deployment (Render + Firebase)

The app runs as one Render web service (`render.yaml`). Names and draws live in
Firebase Realtime Database (`/list`, `/mapped`), so nothing is stored on Render's disk.

## Environment variables

Set in the Render dashboard (and in a local `.env` for development):

- `FIREBASE_SERVICE_ACCOUNT` - service account JSON as a single-line string
- `FIREBASE_DATABASE_URL` - Realtime Database URL, e.g. `https://<project>-default-rtdb.firebaseio.com`

Render sets `PORT` and `NODE_ENV` itself. Use Node 24.

## Local run

```bash
yarn install
yarn dev          # Vite dev server, http://localhost:3000
yarn dev:server   # Express API, http://localhost:3001 (second terminal)
```

Production build locally: `yarn build && yarn start` (http://localhost:3001).

The photo step needs the camera, which needs HTTPS. Render provides it and
`localhost` also counts as secure.

## Yearly routine

1. Edit `back/public/list.json`: each person needs `id` (unique number), `name`, and
   `groupId`. People with the same `groupId` never draw each other.
2. Run `yarn reset-db`. It checks the file, shows what it will write and how many draws
   it will delete, and only acts if you type `RESET`. Anything else aborts with nothing written.
   It uses the credentials in `.env`, i.e. the live database.
3. `git push origin master` - Render redeploys.
4. Open the site and check the list. Do not draw, a draw is permanent.

## First-time setup

1. Create a Firebase project with a Realtime Database, and download a service account
   key (Project settings -> Service accounts).
2. In Render choose New + -> Blueprint, connect the repo, then fill in the two env vars above.

## Troubleshooting

- Server fails at start with "Missing Firebase configuration": an env var is empty.
- Free tier spins down after ~15 minutes idle; the first request is slow.
