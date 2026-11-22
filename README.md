# Grapplr MMA Connect

Find training partners, build your crew, and rep your gym. Launching in Longwood, Orlando & Central Florida.

One React codebase ships to **web** (Vercel), **iOS**, and **Android** (Capacitor).

## Stack (all free tiers)

- React 19 + Vite + Tailwind CSS 4
- Firebase Auth + Firestore (optional — without keys the app runs in **demo mode** with seeded Central Florida data stored in the browser)
- Capacitor 8 for native iOS / Android shells
- Vercel for web hosting

## Run locally

```bash
npm install
npm run dev
```

## Go live with Firebase

1. Create a project at https://console.firebase.google.com
2. **Authentication** → enable Email/Password and Google.
3. **Firestore** → create database, then deploy rules: `npx firebase-tools deploy --only firestore:rules`
4. **Project settings → Your apps → Web app** → copy keys into `.env` (see `.env.example`), and add the same `VITE_FIREBASE_*` vars in Vercel → Project → Settings → Environment Variables.
5. Add your domain (e.g. `grapplr.org`) under Authentication → Settings → Authorized domains.
6. Seed gyms by adding docs to the `gyms` collection (fields: `name`, `city`, `lat`, `lng`, `openMats`, `description`), or let gym owners add them in-app.
7. Review user reports in the `reports` collection daily (App Store requirement).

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
- Demo account for reviewers: create one in Firebase and put it in App Review notes
- Age rating: 17+ (user-generated content, unrestricted messaging)
