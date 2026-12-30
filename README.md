# Grapplr MMA Connect

MMA training networking tool. Find training partners, build your crew, and rep your gym. Live nationwide across the US (all 50 states + DC), with international expansion planned.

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

### Nationwide test profiles

For database testing only, use the Supabase CLI and Docker to run `supabase init` and `supabase start` in a separate, unlinked local directory. Leave the database on its default port (`127.0.0.1:54322`). With `psql` on your `PATH`, run these from the Grapplr project directory:

```bash
PGPASSWORD=postgres psql -X -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 54322 -U postgres -d postgres -f supabase/schema.sql
node scripts/seed-local-athletes.mjs
```

The seed creates 500 synthetic athlete profiles per state (25,000 total, excluding DC). Their names are labeled `(Test)`, and their Auth records are banned from signing in and have non-deliverable emails. Rerunning the seed updates the same fixtures. Do not copy the fixture data to a public or production database.

To export just 2,500 spreadsheet rows (50 per state) without contacting any database:

```bash
node scripts/seed-local-athletes.mjs --csv /path/to/grapplr-test-athletes.csv
```

### Invite real athletes from a spreadsheet

Export a CSV with `email,name,consent` as its header. Set `consent` to `yes` only when the person explicitly asked to receive a Grapplr invitation. A name is optional.

```bash
node scripts/import-athlete-invites.mjs /path/to/opt-in-contacts.csv /path/to/new-invite-drafts.csv
```

The importer skips contacts without consent (including addresses with conflicting rows), deduplicates addresses, and prepares one draft per person. Review the drafts and send them privately using your existing email workflow. No emails are sent and no accounts are pre-created; recipients follow the tracked link and set up their own profiles. Keep contact and draft files out of the repository.

## Go live with Supabase

1. Create a free project at https://supabase.com/dashboard.
2. **SQL Editor** → paste `supabase/schema.sql` → Run (tables, row-level security, realtime; safe to re-run).
   Then paste `supabase/rewards.sql` → Run to switch on Grapplr Rewards points (see `docs/rewards.md`). Until then the app shows rewards as coming soon.
3. **Authentication → URL Configuration**: Site URL = your domain; add `https://<domain>/login` and `http://localhost:5173/login` to Redirect URLs.
4. **Authentication → Sign In / Providers**: Email is on by default. To enable the web login buttons, [configure Google and Facebook](#web-social-sign-in).
5. **Project Settings → API**: copy the Project URL and anon key into `.env` (see `.env.example`) and into Vercel:
   `vercel env add VITE_SUPABASE_URL production` and `vercel env add VITE_SUPABASE_ANON_KEY production`, then redeploy.
6. Approve gym claims in SQL Editor: `select approve_gym_claim('<id from gym_claims>');`
7. Approve community spots by setting `status = 'approved'` in Table Editor → `spots`.
8. Review user reports in the `reports` table daily (App Store requirement).

### Web social sign-in

The website shows Google and Facebook alongside email/password. If a provider has not been enabled in Supabase, its button explains that email sign-in is still available. Native iOS and Android continue to use email only.

1. In Supabase **Authentication → URL Configuration**, allow `https://grapplr.org/login` as a Redirect URL. Allow `http://localhost:5173/login` in the project used for local testing.
2. **Google:** In [Google Auth Platform](https://console.cloud.google.com/auth/overview), configure branding and an External audience, then create a **Web application** OAuth client. Add `https://grapplr.org` as an Authorized JavaScript origin and the Supabase callback below as an Authorized redirect URI. In Testing, add test users; publish to Production when ready for public sign-in. See the [Supabase Google guide](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) for scope and consent screen details.
3. **Facebook:** Create a [Meta developer app](https://developers.facebook.com/apps/) with Facebook Login. Add the same Supabase callback under **Valid OAuth Redirect URIs**, and enable `email` and `public_profile`. Complete Meta's publish and permission requirements before opening it to the public. See the [Supabase Facebook guide](https://supabase.com/docs/guides/auth/social-sign-in/auth-facebook).
4. In [Supabase Sign In / Providers](https://supabase.com/dashboard/project/yuojzzbnqqgkqdmsjovg/auth/providers), enter each provider's client ID (App ID for Facebook) and secret, enable it, and save. Store the secrets only in the provider and Supabase dashboards, not in Vite/Vercel environment variables or source control. The buttons use the live Supabase settings, so enabling providers does not require another frontend deployment.

The provider-side callback for Grapplr is `https://yuojzzbnqqgkqdmsjovg.supabase.co/auth/v1/callback`. It is not the Grapplr `/login` URL; Supabase redirects users there after completing authentication.

## Organic growth (SEO + referrals)

- **Public gym directory:** `/martial-arts` → `/martial-arts/{state}` → `/martial-arts/{state}/{city}` (+ `/bjj`, `/mma`, `/muay-thai`, …) and `/gym/{id}/{slug}` for every gym. Server-rendered by `api/seo.js` (no login, cached at the edge) with structured data, so search engines can index ~41k pages.
- **Technique library:** `/learn` → `/learn/{discipline}` → `/learn/{discipline}/{technique}` is public (no login) and shareable. Lessons for BJJ, wrestling, judo, Muay Thai, boxing, kickboxing, and MMA embed credited coaches' YouTube videos (click-to-load, `youtube-nocookie`) with key details, mistakes, a drill timer, and a quick check. Progress is saved on the device. Lesson content lives in `src/lib/techniques.js`. Run `npm run videos:check` after editing it, and periodically, to confirm each video still exists and allows embedding. Share links add `utm_source=technique-share` and the sharer's `ref`.
- **Sitemaps:** `npm run build` writes `dist/sitemap.xml` plus `dist/sitemaps/*`.
- **Referrals:** `?ref=` / `utm_source` / referring site are captured on first visit and saved to the profile as `joinedVia` at signup. Invite, recap, and gym-share links include the sharer's id (`referredBy`).
- **Gym member invites:** `/claim#invite-members` has a message owners can copy into their gym chat. Its link opens account creation and tags first-touch signups `gym-invite`; athletes complete their own profiles.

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
