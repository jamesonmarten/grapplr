# Grapplr Launch Promotion Kit

Copy-ready posts for every channel where grapplers actually hang out, in launch order.

## Before you post anything

1. **Take grapplr.org out of demo mode** (Supabase keys, see SUBMISSION.md section 0). Every visitor from a launch post sees fake athletes until then, and you only get one first impression.
2. Seed real activity: get 10–20 people from your own gym signed up with photos, plus a few posts and open mats, so the first visitors find a live community.
3. Use a tracking link per channel, e.g. `https://grapplr.org/?ref=reddit-bjj`. The app does not record `ref` yet, so turn on Vercel Web Analytics (it shows query params) or add a signup-source field.
4. Post from **your personal accounts** as the founder. Founder stories get traction; brand accounts and reposting the same text get flagged as spam.
5. Stay in the comments for the first 2 hours after every post. Reply to everything.

## Launch order

| Week | Channel | Why |
|---|---|---|
| 1 | Your gym + nearby Central Florida gyms (in person, group chats) | Real members make every later post credible |
| 1 | Instagram + TikTok (start posting short videos) | Where grapplers spend their time; builds slowly, so start early |
| 2 | r/bjj, r/BJJ_Training, r/MMA, r/amateur_boxing, r/MuayThai, r/wrestling, r/judo | Largest concentrated audience; stagger 2–3 days apart |
| 2 | Local Facebook groups ("Orlando BJJ", "Florida Jiu Jitsu", state open-mat groups) | Highest conversion for local partner-finding |
| 3 | BJJ podcasts and YouTubers (outreach email below) | One mention reaches tens of thousands |
| 3 | Gym owners (outreach CSV via `scripts/outreach.mjs`) | Claimed gyms bring their whole roster |
| After store approval | Product Hunt, r/SideProject, Hacker News "Show HN", r/apps | Tech audiences, good for press and backlinks |
| Ongoing | Tournaments (IBJJF, NAGA, Grappling Industries, AGF) | Flyers/QR codes at local events; travelers need drop-ins |

---

## Reddit

**Rules:** read each sub's self-promo rules first. r/bjj generally allows it if you're a real participant and ask for feedback; never post the same text in multiple subs on the same day.

### r/bjj
**Title:** I got tired of showing up to empty open mats, so I built a free app to find training partners and drop-in gyms (feedback wanted)

> Oss everyone,
>
> Two problems kept bugging me: finding someone to drill with outside class, and finding a gym to drop in at when I travel without DMing ten gyms on Instagram.
>
> So I built **Grapplr** (grapplr.org). It's free:
>
> - **Find partners near you** by belt, weight, gi/no-gi, and schedule, then message to set up rounds
> - **Map of ~34,000 gyms** in all 50 states with schedules and drop-in prices reported by members; request a drop-in from the app
> - **Training log** (type or voice) that shows what you're catching people with and what's catching you
> - Open mat RSVPs, gym check-ins, and a feed for training recaps
>
> Report/block on everything, approximate location only.
>
> Honest question for this sub: what would make you actually use something like this? And gym owners, would drop-in requests through an app help or annoy you?

### r/MMA / r/MuayThai / r/amateur_boxing / r/wrestling / r/judo
Same body; swap the hook:
- MMA: "Finding sparring partners at your level outside your gym is hard. Built a free app for it."
- Muay Thai / boxing: "Built a free map of ~34k combat sports gyms with drop-in prices from members."
- Wrestling: "Wrestlers looking for off-season mat time: free app to find partners and open mats."

### r/SideProject / r/apps (after store launch)
**Title:** I built a social + training-log app for 10M+ combat sports athletes. React + Capacitor + Supabase, solo.
Focus on the build story: the stack, scraping 34k gyms from OpenStreetMap + Overture, voice logging, and App Store review lessons.

---

## Instagram / TikTok / YouTube Shorts

Post 3–5×/week. Vertical video of real rolling plus screen recordings of the app. Hook in the first 2 seconds.

**Video ideas:**
1. "POV: you're traveling and need an open mat" → open the map, tap a gym, request a drop-in (15s)
2. "My training log after 100 rounds" → submission stats screen (shows the payoff)
3. "Rating every gym I dropped into this month" (recurring series, tag the gyms)
4. "Finding a training partner at my exact weight and belt in 10 seconds" (Discover screen)
5. Founder story: "I couldn't find drilling partners, so I built an app" (talking head + mat footage)
6. Duet/stitch popular BJJ clips: "Want to drill this? Find a partner near you"

**Caption template:**
> Find training partners, open mats, and drop-in gyms anywhere in the US 🥋 Free at grapplr.org (link in bio)
> #bjj #jiujitsu #brazilianjiujitsu #nogi #mma #grappling #openmat #bjjlifestyle #muaythai #wrestling #bjjtraining #jiujitsulifestyle

**Bio:** Find training partners + open mats near you 🥋 Free · 34k gyms · grapplr.org

**Tag gyms** you feature; many will reshare.

---

## Facebook groups

> Hey all, I'm a [belt] at [gym] in [city]. I built a free app called Grapplr to find training partners and open mats. You can search by belt/weight/schedule and there's a map of every gym with drop-in info. It's grapplr.org. Would love to get more [city] folks on it so we can actually find each other for extra rounds. Feedback welcome! Oss 🤙

Ask the admin before posting in groups that ban promotion. Offer to list the group's open mats in the app.

---

## Gym owner outreach (email / DM)

**Subject:** [Gym name] is already on Grapplr (claim it free)

> Hi [Name],
>
> [Gym name] is listed on Grapplr, a free app athletes use to find training partners and drop-in gyms. [N] athletes have already requested to train at your gym.
>
> Claim your listing free at grapplr.org/claim/[id] to post your schedule and open mats, set drop-in prices, and approve drop-in requests directly.
>
> No cost and no contracts. Just more mat fees from visitors.
>
> Oss,
> [Your name], founder, Grapplr

Use `node scripts/outreach.mjs` to export gyms with contact info and demand counts.

---

## Podcast / YouTuber outreach

Targets: BJJ podcasts, travel-BJJ YouTubers, local-scene creators, and competition promoters.

**Subject:** Free tool for your audience: find partners & drop-in gyms anywhere

> Hi [Name], big fan of [specific episode/video]. I'm a [belt] who built Grapplr, a free app to find training partners and drop-in gyms (34k gyms mapped across the US). Your audience travels and trains a lot, so I think they'd get real use out of it. Happy to come on and talk about building it, or to give you a featured spot for your academy. Either way, would love your honest take.

---

## Product Hunt (after store approval)

- **Tagline:** Find training partners and open mats anywhere
- **Description:** Grapplr connects BJJ, MMA, Muay Thai, and wrestling athletes with partners at their level, 34,000+ gyms with drop-in info, and a voice-powered training log. Free.
- Launch Tuesday–Thursday at 12:01am PT. Line up 20+ supporters to comment (not just upvote) in the first hours.

---

## In person

- QR-code flyer/sticker: "Need rounds? Find training partners & open mats → grapplr.org" (print at tournaments, gym bulletin boards, and supplement shops)
- Offer gyms a free "Featured" month in exchange for announcing Grapplr to their members.

## What to track weekly

Signups per channel (`?ref=`), profiles completed, first message sent, gyms claimed, 7-day retention. Double down on the channel with the best *completed profiles*, not clicks.
