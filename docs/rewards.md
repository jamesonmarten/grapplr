# Grapplr Rewards points

Members earn points for training that someone else confirms, then spend them in the app.
Points are not money, not a crypto token, can't be cashed out, and can't be sent to another member.

## Earning

| Rule | Value |
| --- | --- |
| Points per confirmed session | 10 |
| Who can confirm | A training partner on Grapplr, or the gym's owner/instructor for a session at that gym |
| Daily cap | 2 sessions a day earn points (20 points); more can be confirmed but earn 0 |
| Same partner | Earns once per day and 3 times per 7 days for the same member/partner pair |
| Confirmer limit | One member can confirm at most 5 partner sessions in 24 hours |
| Minimum session | 20 minutes |
| Window | Session date in the last 7 days; a request expires 7 days after it's sent |
| Blocks | Members who blocked each other can't confirm each other |

Flow: a member logs a session, picks "ask a partner" or "ask my gym", the confirmer sees the
session summary on their Rewards page and taps Confirm or Not me. Points land in the member's
ledger only when the database function approves it, so the app can't grant points on its own.

Gym check-ins alone don't earn points, because a member can check themselves in.

## Spending

- **Badges** (platform): Mat Rat 50, Open Mat Regular 150, Iron Lungs 300. Shown on the profile. Once each.
- **Featured profile**: 200 points for 7 days at the top of nearby members' Discover deck. Stacks.
- **Gym perks**: a claimed gym's owner or instructor creates them (for example a free drop-in or
  money off gear), sets the cost and an optional stock. Redeeming gives the member a 6-character code
  that gym staff mark as used. Codes expire after 60 days. The gym provides the perk, not Grapplr.

## Where it lives

- `supabase/rewards.sql`: tables, row level security and the functions that move points. Run after `schema.sql`.
- `src/lib/rewards.js`: the same rules and catalog for the browser demo, plus labels.
- `src/pages/Rewards.jsx` (`/rewards`): balance, confirmations, catalog, codes, gym staff tools.
- `scripts/test-rewards.mjs`: runs the SQL in an in-memory Postgres and checks every rule.

## Before launch

- Add a Rewards section to the Terms: points have no cash value, can't be transferred or sold,
  Grapplr can change the catalog or remove points gained by abuse, gym perks are the gym's offer.
- Review the caps after a few weeks of real use.
