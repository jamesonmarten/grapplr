# Grapplr Go-To-Market Plan

**Goal:** become the default way grapplers and fighters find training partners, open mats, and gyms. Start dense in Longwood/Orlando, then go nationwide.

**Core insight:** a partner-finding app is only useful when it already has people nearby. So win **gyms first**: each gym brings its whole roster. Make it worthwhile for gyms to push Grapplr to their students, and for students to bring friends.

---

## 1. The offer

### For gyms: "Founding Gym" (claim before March 1, 2027)
| They get | Cost to you |
|---|---|
| Free verified gym page: schedule, prices, drop-in requests, member offer | $0 |
| **90 days of Featured placement free** (top of local search, gold map pin, badge; normally $4.99/mo) | $0 (granted automatically when you approve their claim) |
| A steady stream of drop-ins and trial students from Grapplr members | $0 |

**What we ask in return:** post a **Grapplr member offer** (e.g. "First class free" or "Free open mat drop-in") and hang the Grapplr poster. Gyms already give free trial classes, so this just points that offer at new people.

### For athletes
| They get | Cost to you |
|---|---|
| Free partner matching, open mats, gym map, training log | $0 |
| **Member offers** at local gyms (free first classes and open mats), set by the gyms | $0 |
| **Founding Member badge** on their profile if they join before March 1, 2027 | $0 |
| An invite count on their profile ("12 athletes joined with your link"), for bragging rights | $0 |

**Why this works:** the main incentive is free mat time at real gyms, which costs you nothing because gyms fund it to win students. Wait to add gear giveaways until you have about 100 members (section 7).

### Built and live in the app
- **Founding Member badge:** shows automatically for anyone who finishes signup before March 1, 2027.
- **Member offer:** gym owners can add or edit it on their gym page. It shows in the app and on the public, search-indexed gym pages.
- **Automatic 90-day Featured grant:** runs when you approve a claim before the cutoff.
- **Invite count:** shown on the Me page. Every signup records its source (flyer, letter, poster, invite, or Google).

---

## 2. Before you print (this week)

- [x] **support@grapplr.org and hello@grapplr.org work.** grapplr.org is a secondary domain in your Google Workspace; both addresses are aliases that land in jameson@devcabin.tech (Google MX + SPF in Vercel DNS). To reply *as* support@, add it in Gmail → Settings → Accounts → "Send mail as".
- [ ] **Upgrade Resend to Pro ($20/mo) before you flyer heavily.** The free plan sends 100 emails a day, and each signup needs a confirmation email.
- [ ] **Claim your own gym** on Grapplr, add a member offer, and get 10–20 teammates signed up with photos. The first people to arrive should find real members.
- [ ] **Print** from `store/flyers/longwood/` (PDFs are ready; see section 3 for quantities).
- [ ] **Daily ops habit, 5 minutes:**
  ```sql
  -- pending gym claims: verify by calling the gym's listed phone, then approve
  select id, gym_id, name, email, phone, data, at from gym_claims where status = 'pending' order by at;
  select approve_gym_claim('<claim id>');   -- also grants the 90-day Founding Featured automatically
  -- reports (Apple/Google require action within 24h)
  select * from reports order by at desc limit 50;
  ```

---

## 3. Phase 1: Local blitz, Longwood/Orlando (weeks 1–6)

### Materials (`store/flyers/longwood/`; regenerate any time with `node scripts/flyers.mjs`)
| File | Use | Print |
|---|---|---|
| `gym-letters.pdf` | **99 personalized letters**, one per combat-sports gym within 15 mi, each with its own claim QR | 1 each (99 pages), color |
| `gym-poster.pdf` | Bulletin-board poster you leave with every gym | 100, color |
| `athlete-flyer.pdf` | Coffee shops, supplement stores, campus boards, tournaments | 50 |
| `athlete-cards.pdf` | 4 handout cards per sheet; cut and hand out after open mats and at tournaments | 125 sheets = 500 cards |
| `route.csv` | Visit checklist sorted by city, with columns to track your progress | Open in Google Sheets |

**Print budget:** about $90–150 at a local print shop or Staples (color letter pages ~$0.40–0.60 each, plus cardstock for the cards).

**Re-run the flyer script once 5+ gyms have member offers.** The athlete flyer will then list those offers automatically ("🎁 Member offers at local gyms"), which makes it much stronger.

### Week-by-week
| Week | Gyms | Athletes |
|---|---|---|
| 1 | Your gym + the 10 closest BJJ/MMA gyms. Visit at **open mat or right before evening class**; ask for the owner or head instructor. | Sign up your own gym's members in person (QR on your phone). |
| 2 | 20 more gyms (Altamonte, Casselberry, Winter Springs, Lake Mary). Follow up by phone with week-1 gyms that haven't claimed. | Drop athlete flyers at supplement shops, GNC, coffee shops near gyms. |
| 3–4 | Finish the 99. Second visit to "maybe" gyms with a printed poster. | Hand out cards at the first local tournament (NAGA, Grappling Industries, AGF, local in-house). |
| 5–6 | Ask claimed gyms to announce Grapplr in class and in their group chats. Offer to set up their page for them on the spot. | Run the first "Open Mat Night" with a partner gym and promote it in the app (Events). |

### Door-to-door script (60 seconds)
> "Hey coach, I'm Jameson. I train at [gym] here in Longwood. I built Grapplr, a free app where local grapplers find training partners and gyms to drop in at. **Your gym's already on it.** Here's your page." *(Hand over the letter and point to the QR.)* "It's free to claim, no card, no contract. Gyms that claim before March 1st get 90 days of Featured placement free, so you show up first when people search for BJJ around here. Most gyms put up a free first class for Grapplr members, which is basically free trial-class leads. Want me to set it up with you right now? It takes 2 minutes."

**Objections**
- *"We don't need more apps."* → "You don't have to use it day to day. Claim it so your info and schedule are right, and drop-in requests go to you. People are finding your gym on Google either way."
- *"What does it cost?"* → "Nothing. The page is free forever. After the free 90 days, Featured is $4.99 a month and optional."
- *"We don't do free classes."* → "Then make the offer something like 'Free open mat drop-in' or '$10 off the first month'. Whatever works for you."
- *"Who are you?"* → "A local grappler. Here's my page and my email." (Bring a business card.)

**Ask every gym for 3 things:** (1) claim now, on your phone if possible, (2) set a member offer, (3) hang the poster.

### Phase 1 targets (end of week 6)
| Metric | Target |
|---|---|
| Gyms visited | 99 |
| Gyms claimed | 30 (≈30%) |
| Gyms with a member offer | 20 |
| Athlete signups | 300 |
| Weekly active athletes | 100 |

---

## 4. Phase 2: All of Central Florida (months 2–3)

- **Generate the next rings** of materials:
  `node scripts/flyers.mjs --radius 35 --area central-fl --city "Central Florida"` (Kissimmee, Sanford, Clermont, Deltona, Daytona). Skip gyms you've already visited by filtering `route.csv`.
- **Gym referral loop:** each claimed gym introduces you to 2 owners they know (owners all know each other). Give the referring gym **30 more days of Featured**: add a row to `featured_gyms` or extend `current_period_end`.
- **Ambassadors:** recruit one athlete per gym (blue belt or higher, active in their gym chat). Perks: Founding badge, a Grapplr rash guard (~$25), and first look at features. Their job: post their invite link in the gym group chat and hang the poster. Track them through the invite count.
- **Events:** co-host a monthly multi-gym open mat (rotate host gyms). Post it in Grapplr Events. That gives every member a reason to open the app weekly.
- **Local Facebook and Instagram:** "Orlando BJJ", "Central Florida Grappling", and similar groups. Use the copy in `PROMOTION.md`. Post the monthly open mat, not ads.

**Targets (end of month 3):** 75 Central Florida gyms claimed, 1,500 athletes, 10 gyms paying for Featured after their free period.

---

## 5. Phase 3: Nationwide (months 3–12)

Grapplr already has **public pages for all 33,891 US gyms**, submitted to Google and Bing. Nationwide growth is mostly about making those pages convert, then scaling outreach.

1. **Search (running already, compounds):** watch Search Console weekly. When a city starts getting impressions, that's the next market for outreach. Gyms that claim their page and post offers rank better, because their pages have unique content.
2. **Email outreach to gyms (automated, low cost):**
   - `node scripts/outreach.mjs https://grapplr.org FL` builds a list of gyms with emails and claim links (works for every state).
   - Send 50–100 a day from a sending subdomain (e.g. `hello@send.grapplr.org` through Resend) so your main domain's reputation is protected.
   - **Required by CAN-SPAM:** your physical mailing address, a one-click unsubscribe, an honest subject line, and honoring opt-outs (`data/outreach/suppressed.txt`).
   - Message: "Your gym is already on Grapplr. [N] athletes near you. Claim free, get 90 days Featured free through March 1."
3. **Instagram and TikTok:** 3–5 short videos a week. Ideas: "POV: you're traveling and need an open mat", gym spotlights for partner gyms (tag them, they reshare), training-log stats. Copy is in `PROMOTION.md`.
4. **Reddit and communities:** r/bjj and others. Post once you have a strong local story ("100 gyms in Orlando use it"), not before.
5. **Tournaments:** QR cards at NAGA, Grappling Industries, and AGF events in Florida, then regionally. Ask promoters to list their events on Grapplr.
6. **Podcasts and YouTube:** pitch the travel/open-mat angle (template in `PROMOTION.md`).
7. **App stores:** submit iOS and Android once 1–2 local gyms are active, so App Review sees real activity (`SUBMISSION.md`).
8. **International:** after US product-market fit (checklist in `SUBMISSION.md` section 7).

**Targets (month 12):** 1,000 claimed gyms nationwide, 25,000 athletes, 150 paying Featured gyms.

---

## 6. Revenue

| Stream | Price | When |
|---|---|---|
| **Featured listing** (live) | $4.99/mo per gym, sold on the web | Founding gyms convert after their free 90 days |
| **Gym Pro** (build next) | $19–29/mo: lead inbox, analytics (views, drop-in requests), multiple admins, highlighted events | Month 4+, once gyms see leads arriving |
| **Event promotion** | $10–25 per promoted seminar or tournament | Month 6+ |
| **Gear partnerships and affiliates** | Commission or sponsorship from gi and rash guard brands | Once you have 5k+ athletes |

**Illustrative only (your inputs, not a forecast):** 150 Featured gyms × $4.99 ≈ $750/mo, plus 50 Gym Pro × $24 ≈ $1,200/mo, so about **$1,950/mo by month 12**. Running costs at that scale are about $70–120/mo (Vercel, Supabase, and Resend Pro, each around $20–25/mo on paid plans). Gyms are the paying customers; athletes stay free.

---

## 7. Giveaways (later, done right)

Hold off until about 100 local members, so prizes feel real and you can measure the effect. When you run one:
- Prize ideas: a premium gi or rash guard, or a month of membership donated by a partner gym (free to you, good exposure for them).
- **Legal basics (Florida/US):** publish **official rules** (sponsor, eligibility 18+ US, entry period, free entry method, odds, prize value, how winners are picked and notified). "No purchase necessary" applies. Signup is free, so that's satisfied. If total prizes in a Florida promotion are **over $5,000**, you must file with the state and post a bond, so keep each promotion under $5k. Don't require reviews or ratings to enter. Have a lawyer glance at your first rules page.
- Entries: 1 for joining plus 1 per friend who joins with your invite link (already tracked).

---

## 8. Metrics: check every Monday

Run in Supabase → SQL Editor:
```sql
-- signups by source (flyer, letter, poster, invite, Google)
select coalesce(data->'joinedVia'->>'source', 'direct') as source, count(*)
from profiles group by 1 order by 2 desc;

-- new athletes per week
select date_trunc('week', to_timestamp((data->>'acceptedTermsAt')::bigint / 1000)) as week, count(*)
from profiles where data ? 'acceptedTermsAt' group by 1 order by 1 desc;

-- claimed gyms and gyms with offers
select count(*) filter (where owner_uid is not null) as claimed,
       count(*) filter (where data ? 'memberPerk' and data->>'memberPerk' <> '') as with_offer
from gyms;

-- top inviters (ambassador candidates)
select data->'joinedVia'->>'referredBy' as inviter, count(*) from profiles
where data->'joinedVia' ? 'referredBy' group by 1 order by 2 desc limit 20;

-- Featured: founding (free) vs paid
select case when stripe_subscription_id like 'founding-%' then 'founding' else 'paid' end, count(*)
from featured_gyms where current_period_end > extract(epoch from now()) * 1000 group by 1;
```
Plus Search Console (impressions and clicks on `/martial-arts/...` and `/gym/...` pages) and Bing Webmaster Tools.

**What good looks like:** at least 25% of visited gyms claim; at least 40% of signups finish their profile; each claimed gym brings in 10+ members within 30 days.

---

## 9. 90-day calendar

| Week | Focus | Done when |
|---|---|---|
| 0 | support@ email working, Resend Pro, own gym claimed + 15 teammates | Ready to print |
| 1–2 | First 30 gyms visited | 10 claimed |
| 3–4 | Remaining 69 gyms, first tournament | 25 claimed, 200 athletes |
| 5–6 | Gym referrals, first multi-gym open mat | 30 claimed, 300 athletes, re-run flyers with offers |
| 7–8 | Ambassadors at 10 gyms, Central FL ring 2 printed | 50 claimed |
| 9–10 | Email outreach to FL gyms, Instagram cadence | 75 claimed, 1,000 athletes |
| 11–12 | App Store and Play submissions, first Founding gyms convert to paid | 1,500 athletes, 10 paying gyms |

---

## 10. Guardrails

- Only promise offers a gym has actually set. The athlete flyer only lists real offers pulled from the database.
- Ask before hanging flyers in any business.
- Verify every gym claim (call the gym's listed phone) before approving. A fake claim could hijack a real gym's page.
- Check reports daily; app store policies require action on objectionable content within 24 hours.
- Respond to every gym email within one business day. Gyms talk to each other, so a good reputation spreads.
