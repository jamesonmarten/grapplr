# Grapplr MMA Connect

MMA training networking tool. Find training partners, build your crew, and rep your gym. Launching in Longwood, Orlando & Central Florida.

One React codebase ships to **web** (Vercel), **iOS**, and **Android** (Capacitor).

## Stack (all free tiers)

- React 19 + Vite + Tailwind CSS 4
- Supabase Auth + Postgres + Realtime (optional — without keys the app runs in **demo mode** with seeded data stored in the browser)
- Capacitor 8 for native iOS / Android shells
- Vercel for web hosting

## Run locally

```bash
npm install
npm run dev
```

## Go live with Supabase

1. Create a free project at https://supabase.com/dashboard.
2. **SQL Editor** → paste `supabase/schema.sql` → Run (tables, row-level security, realtime; safe to re-run).
3. **Authentication → URL Configuration**: Site URL = your domain; add `https://<domain>/login` and `http://localhost:5173/login` to Redirect URLs.
4. **Authentication → Providers**: Email is on by default; enable Google with an OAuth client from Google Cloud (optional).
5. **Project Settings → API**: copy the Project URL and anon key into `.env` (see `.env.example`) and into Vercel:
   `vercel env add VITE_SUPABASE_URL production` and `vercel env add VITE_SUPABASE_ANON_KEY production`, then redeploy.
6. Approve gym claims in SQL Editor: `select approve_gym_claim('<id from gym_claims>');`
7. Approve community spots by setting `status = 'approved'` in Table Editor → `spots`.
8. Review user reports in the `reports` table daily (App Store requirement).

## Mobile apps

```bash
npm run icons     # regenerate icons/splash from public/favicon.svg
npm run ios       # build, sync, open Xcode
npm run android   # build, sync, open Android Studio
```

**iOS (App Store):** in Xcode set your Team under Signing & Capabilities, bump version, Product → Archive → Distribute.
**Android (Play Store):** install Android Studio, open the project, Build → Generate Signed App Bundle.

### Store review checklist (already built in)

- Report + block on every profile, zero-tolerance Terms accepted at signup (Apple 1.2)
- In-app account deletion: Me → Delete account (Apple 5.1.1)
- Privacy policy: `/privacy`, terms: `/terms`, support: `/terms#support`
- Location permission strings (approximate location only)
- Native apps use email sign-in only (Google OAuth is blocked in webviews; avoids Apple 4.8)
- Demo account for reviewers: create one in Supabase → Authentication → Users and put it in App Review notes
- Age rating: 17+ (user-generated content, unrestricted messaging)
