# DeniTracker

A mobile-first dashboard for tracking customer debts, payments, and WhatsApp reminders.

## Run locally

```bash
npm install
npm run dev
```

Create a production build with `npm run build`.

## Deploy to GitHub Pages

The Vite base path is configured for this repository (`/denitracker-/`). Publish the `dist` build to the `gh-pages` branch with:

```bash
npm run deploy
```

In the repository's **Settings → Pages**, choose **Deploy from a branch**, then select `gh-pages` and `/(root)`.

## Data and backend

The current interface uses sample data persisted in the browser's local storage. The SQL migration under `supabase/migrations` defines a starting schema and row-level security policies; Supabase authentication and live database operations still need to be connected before using this for real financial records.

The `.env.example` contains placeholders only. Never commit Supabase service-role keys or other private credentials.
