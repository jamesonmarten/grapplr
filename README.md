# Grapplr MMA Connect

MMA training networking tool. Find training partners, build your crew, and rep your gym. Live nationwide across the US (all 50 states + DC), with international expansion planned. Born in Central Florida.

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

## Organic growth (SEO + referrals)

- **Public gym directory:** `/martial-arts` → `/martial-arts/{state}` → `/martial-arts/{state}/{city}` (+ `/bjj`, `/mma`, `/muay-thai`, …) and `/gym/{id}/{slug}` for every gym. Server-rendered by `api/seo.js` (no login, cached at the edge) with structured data, so search engines can index ~41k pages.
- **Sitemaps:** `npm run build` writes `dist/sitemap.xml` plus `dist/sitemaps/*`.
- **Referrals:** `?ref=` / `utm_source` / referring site are captured on first visit and saved to the profile as `joinedVia` at signup. Invite, recap, and gym-share links include the sharer's id (`referredBy`).

**Auth email:** Supabase sends auth emails (confirm signup, password reset) through Resend SMTP from `no-reply@grapplr.org` (Authentication → Emails → SMTP Settings: host `smtp.resend.com`, port 465, user `resend`, password = a Resend sending-only API key scoped to grapplr.org). Resend DNS records (DKIM, SPF via `send`/`rsend`, DMARC) live in Vercel DNS. "Confirm email" is on; the auth email rate limit is 100/hour. Resend's free plan allows 100 emails/day and 3,000/month, so upgrade Resend before a large launch.

After each production deploy:
1. `vercel --prod` (or push to main if Git deploys are on)
2. `npm run indexnow` submits all URLs to Bing/DuckDuckGo/Yahoo/Yandex
3. Once: verify grapplr.org in [Google Search Console](https://search.google.com/search-console) and submit `https://grapplr.org/sitemap.xml`; do the same in [Bing Webmaster Tools](https://www.bing.com/webmasters) (it can import from Google)

See who joined from where: `select data->'joinedVia'->>'source' as source, count(*) from profiles group by 1 order by 2 desc;`

## Mobile apps

Native builds require the Supabase keys in `.env.local`; `npm run check:native` blocks demo-mode store builds.

```bash
npm run icons            # regenerate icons/splash from public/favicon.svg
npm run ios              # build, sync, open Xcode (set your Team, then Product → Archive)
npm run android          # build, sync, open Android Studio
npm run android:bundle   # signed release AAB → android/app/build/outputs/bundle/release/
node scripts/create-review-account.mjs   # App Review / Play reviewer login
```

Android needs JDK 21 (`/opt/homebrew/opt/openjdk@21`) and the Android SDK (`android/local.properties`). Release signing reads `android/keystore.properties` (gitignored; upload key in `~/.grapplr-keys/`, back it up).

**Full store submission guide, listing copy, privacy/data-safety answers, and review notes: [store/SUBMISSION.md](store/SUBMISSION.md).**

### Store review requirements (built in)

- Objectionable-content filter on all user-generated text, Report on posts/comments/profiles, Block, zero-tolerance Terms at signup (Apple 1.2)
- In-app account deletion: Me → Delete account (Apple 5.1.1(v))
- Privacy policy `/privacy` lists all data and third parties; iOS `PrivacyInfo.xcprivacy` manifest
- AI coach asks consent before sending data to OpenAI (Apple 5.1.2(i))
- No paid featured-listing purchase or links in native apps (Apple 3.1.1)
- Permission strings for location, camera, photos, microphone, speech
- Native apps use email sign-in only (no Sign in with Apple needed, 4.8)
- Age rating 17+ (user-generated content, unrestricted messaging)
- Review reports in the `reports` table daily
