# Store Submission Guide: Grapplr MMA Connect

Release instructions and draft listing copy for **iOS (App Store)** and **Android (Google Play)**. Verify the console declarations against the build you upload; final ratings and approval are determined by the stores.

| | iOS | Android |
|---|---|---|
| Bundle / package ID | `org.grapplr.app` | `org.grapplr.app` |
| Version / build | 1.0 (1) | 1.0 (versionCode 1) |
| Min OS | iOS 15 | Android 7.0 (API 24) |
| Target | iPhone only | API 36 |
| Category | Health & Fitness (secondary: Social Networking) | Health & Fitness |
| Age rating | Complete Apple's questionnaire | Complete Play's IARC questionnaire |

---

## 0. Verify the live backend and prepare reviewer access

Native builds refuse to run without Supabase keys (`npm run check:native`) because demo mode (seeded athletes, data only on the device) would be rejected under Apple 2.1 and Google's deceptive-behavior policy.

1. Grapplr already uses a live Supabase project. Run `npm run check:native` to verify local native builds point to it.
2. Before submitting, use `node scripts/create-review-account.mjs` to create a dedicated email/password reviewer account. The script requires a server-side `SUPABASE_SERVICE_ROLE_KEY` locally; never ship it with the app or share it in chat. Verify the account on the signed build, then enter its credentials only in the consoles' private reviewer-access fields.

The web gym demo at `https://grapplr.org/demo` uses fictional athletes in a browser-only session. It is not a reviewer account or part of native onboarding.

---

## 1. Build

```bash
npm run ios              # checks keys, builds, syncs, opens Xcode
npm run android:bundle   # checks keys, builds, syncs → android/app/build/outputs/bundle/release/app-release.aab
```

**Android signing:** the upload key is at `~/.grapplr-keys/grapplr-upload.jks` and its passwords are in `android/keystore.properties` (backup: `~/.grapplr-keys/keystore.properties.backup`). Neither is committed. **Back both up somewhere safe** (e.g. a password manager). Enroll in Play App Signing so a lost upload key can be reset.

Android Studio isn't required. The CLI SDK is at `/opt/homebrew/share/android-commandlinetools` and Gradle needs JDK 21:
`export JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home`

**iOS:** in Xcode select the **App** target → Signing & Capabilities → choose your Team (Apple Developer Program, $99/yr). Then select *Any iOS Device* → Product → Archive → Distribute App → App Store Connect.

For each later release, bump `MARKETING_VERSION`/`CURRENT_PROJECT_VERSION` in Xcode and `versionName`/`versionCode` in `android/app/build.gradle`.

---

## 2. Listing copy (both stores)

**Name:** Grapplr MMA Connect
**Subtitle (iOS, 30 chars):** BJJ & MMA training partners
**Short description (Play, 80 chars):** Find BJJ & MMA training partners, open mats, and gyms near you. Log every roll.
**Keywords (iOS, 100 chars):** bjj,jiu jitsu,mma,grappling,open mat,sparring,training partner,gym finder,wrestling,muay thai,judo

**Description:**
> Grapplr MMA Connect helps grapplers and fighters find training partners, open mats, and gyms nearby.
>
> FIND YOUR PARTNER: Browse athletes near you by belt, weight class, discipline, and schedule. Connect to build your crew and message them to set up rounds.
>
> MAP & GYM DIRECTORY: Explore thousands of BJJ, MMA, Muay Thai, wrestling, boxing, and judo gyms on a live map, with addresses, phone numbers, websites, schedules, and member-reported drop-in prices. Add community training spots and request to drop in.
>
> TRAINING LOG: Log sessions by typing or by voice. Track rounds, submissions, positions, and partners, and see your stats over time. Ask the built-in coach for drills based on your own data.
>
> COMMUNITY: Share training recaps, give an "Oss", comment, RSVP to open mats and seminars, and check in at your gym.
>
> SAFE BY DESIGN: Report or block anyone in one tap. Our team reviews every report within 24 hours. Only your approximate location is ever used.
>
> Gym owners: claim your free listing to answer drop-in requests and post your schedule.

**Promotional text (iOS):** Open mat this weekend? Find partners and gyms near you in seconds.
**Support URL:** https://grapplr.org/terms#support
**Marketing URL:** https://grapplr.org
**Privacy Policy URL:** https://grapplr.org/privacy
**Copyright:** © 2026 Grapplr

**Screenshots:** [`store/screenshots/ios`](screenshots/ios) (1320×2868, 6.9" display; App Store Connect scales these to smaller iPhones) and [`store/screenshots/android`](screenshots/android) (1082×2402). They were captured from demo-mode data. **Retake them from the live app once real members exist** so they don't show fictional people.
**Play feature graphic (1024×500):** [`feature-graphic.png`](feature-graphic.png).

---

## 3. App Review notes (paste into both stores)

> Grapplr connects martial-arts athletes to find training partners and gyms.
>
> Demo account: <email> / <password> (profile already completed; located in Orlando, FL).
>
> User-generated content safeguards (Guideline 1.2): users must accept the Terms/Community Guidelines (zero tolerance for objectionable content) during sign-up; profanity, slurs, sexual content, and threats are filtered before posting; every post and comment has a Report (flag) button and every athlete profile has Report and Block buttons; blocked users' posts, comments, and messages are hidden immediately; reports are reviewed within 24 hours and offending users are removed.
>
> Account deletion (5.1.1(v)): Me → Delete account. This permanently deletes the account and all associated data.
>
> Location is only requested when the user taps "use my location" and is rounded to ~1 km.
>
> The optional AI coach asks for consent before sending training stats (no name, email, or location) to OpenAI (5.1.2(i)).
>
> The app contains no in-app purchases. Gym owners can buy promoted listings only on our website, and the iOS app neither links to nor mentions that purchase.

---

## 4. Apple App Store Connect

1. **My Apps → +** → New App: iOS, name above, bundle ID `org.grapplr.app`, SKU `grapplr-ios`.
2. **App Privacy** (matches `ios/App/App/PrivacyInfo.xcprivacy`). Data is *not used for tracking*. Declare these, all **Linked to user** and for **App Functionality** only:
   - Contact Info → Email Address, Name
   - Location → Coarse Location
   - User Content → Photos, Emails or Text Messages (in-app messages), Other User Content (posts, comments, ratings)
   - Health & Fitness → Fitness (training log)
   - Identifiers → User ID
3. **Age Rating:** Complete Apple's current questionnaire for the release, including user-generated content, messaging, and combat-sports content. Grapplr's terms require users to be 18+; use the higher rating override where appropriate.
4. **Pricing:** Free. **Availability:** United States (all 50 states + DC). Add countries later as international support ships (see section 7).
5. **Export compliance:** already answered in Info.plist (`ITSAppUsesNonExemptEncryption = NO`).
6. Upload the build from Xcode, attach it to the version, fill in review notes + demo account, then **Submit for Review**.

## 5. Google Play Console

1. **Create app:** name above, App, Free. Accept declarations.
2. **App content:**
   - *Privacy policy:* https://grapplr.org/privacy
   - *App access:* "All or some functionality is restricted" → add the demo account.
   - *Ads:* No ads.
   - *Content rating* (IARC questionnaire): Category "Social/Communication"; users can interact/exchange content = Yes; shares location with other users = No (approximate distance only); violence = none/depictions of real combat sports. Expected: Mature 17+ / PEGI 16 (or Teen; either is fine).
   - *Target audience:* 18+ only.
   - *Data safety:* collected & encrypted in transit; users can request deletion (in-app + https://grapplr.org/privacy). Not shared with third parties for their own purposes, no advertising:
     - Location → Approximate location (App functionality)
     - Personal info → Name, Email address, User IDs (Account management, App functionality)
     - Photos and videos → Photos (App functionality)
     - Messages → Other in-app messages (App functionality)
     - Health and fitness → Fitness info (App functionality)
     - App activity → Other user-generated content (App functionality)
   - *Account deletion URL:* https://grapplr.org/privacy#delete-account (users can request deletion by email without installing the app; in-app path: Me → Delete account).
   - *Health apps declaration:* the training log is "fitness"; no medical claims.
3. **Store listing:** copy from section 2, icon `public/icon-512.png`, feature graphic, phone screenshots.
4. **Testing:** new personal developer accounts must run a [closed test with at least 12 testers opted in continuously for 14 days](https://support.google.com/googleplay/android-developer/answer/14151465). Upload the AAB to *Closed testing*, invite testers, and apply for production access when eligible.
5. **Production → Create release** → upload `app-release.aab` → roll out.

---

## 6. Compliance checklist (built into the code)

- [x] Objectionable-content filter on every user-generated write ([src/lib/moderation.js](../src/lib/moderation.js)): Apple 1.2 / Play UGC policy
- [x] Report on posts, comments, and profiles; block on profiles; zero-tolerance terms accepted at onboarding
- [x] In-app account deletion with cascade delete of all user data: Apple 5.1.1(v) / Play
- [x] Privacy policy lists every data type, SDK, and third party (Supabase, Vercel, Open-Meteo, BigDataCloud, OpenAI, Stripe)
- [x] AI coach asks for consent before sending data to OpenAI: Apple 5.1.2(i)
- [x] No paid featured-listing purchase, price, or billing link in the native apps: Apple 3.1.1 / Play Payments
- [x] Purpose strings for location, camera, photos, microphone, speech recognition (prevents a permission crash)
- [x] `PrivacyInfo.xcprivacy` privacy manifest; `ITSAppUsesNonExemptEncryption = NO`
- [x] Email sign-in only on native, so Sign in with Apple isn't required (4.8)
- [x] Email confirmation links go to https://grapplr.org, not the app's local webview origin
- [x] Android hardware back button navigates in-app history
- [x] Android targets API 36; release AAB signed with upload key
- [x] Native builds blocked from shipping in demo mode
- [ ] Supabase project live + reviewer account (section 0)
- [ ] Apple Developer Team selected in Xcode; Play Console account
- [ ] Moderation: check the `reports` table daily and remove offending users within 24 hours

---

## 7. International expansion: what to change first

The app is nationwide today. Before adding countries in App Store Connect or Play Console, change these:

- **City search is limited to the US:** remove `countryCode=US` in [src/lib/geo.js](../src/lib/geo.js) and show country in labels instead of the state abbreviation.
- **Units:** weight classes are in pounds ([src/lib/constants.js](../src/lib/constants.js)) and distances are in miles ([src/lib/geo.js](../src/lib/geo.js)). Add kg and km based on the user's locale.
- **Gym directory:** `scripts/import-overture.mjs` imports US places only. Overture and OSM cover the world, so extend the import country by country.
- **Phone formatting** in [src/lib/api.js](../src/lib/api.js) assumes 10-digit US numbers.
- **Legal:** EU/UK users need GDPR wording in the privacy policy (legal basis, data controller contact, right of access and portability). Also check the age of digital consent for each country.
- **Store listings:** add localized descriptions and screenshots per language. Update country availability and the Data Safety/App Privacy answers if new services are added.
- **Featured listings:** Stripe prices are in USD. Add local currencies or keep the feature US-only.
