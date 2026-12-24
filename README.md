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

## Supabase setup

1. Create a Supabase project and run the SQL migrations in `supabase/migrations` in order.
2. For local development, copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from the project's API settings. The production build uses `.env.production`, which must contain the project's URL and publishable (formerly anon) key.
3. Start the app with `npm run dev`, create an account, confirm the email if required by your Supabase Auth settings, and create a business workspace.

Sign-in, business setup, customers, debts, payments, and business settings use Supabase. Each workspace is scoped to its authenticated owner by row-level security. Demo data is not loaded or written to local storage.

The `.env.example` contains placeholders only. The anon/publishable key is intended for client use with row-level security enabled; never expose or commit a service-role key or other private credentials. For production, set the Supabase Auth Site URL and add `https://rancheliasomore.github.io/denitracker-/` to its allowed redirect URLs. Email confirmation links return to the deployed app.
