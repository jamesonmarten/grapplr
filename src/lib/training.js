// Training analytics + rule-based coaching. Pure functions so they work offline and in demo mode.
import { POSITIONS, SUBMISSIONS } from './constants.js'

const DAY = 86400e3
const startOfWeek = (t) => {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d.getTime()
}

const bump = (obj, key, n = 1) => {
  obj[key] = (obj[key] ?? 0) + n
}
const top = (obj, n = 5) => Object.entries(obj).sort((a, b) => b[1] - a[1]).slice(0, n)

export function summarize(sessions) {
  const now = Date.now()
  const sorted = [...sessions].sort((a, b) => new Date(b.date) - new Date(a.date))
  const s = {
    sessions: sorted.length,
    minutes: 0,
    monthMinutes: 0,
    weekSessions: 0,
    rounds: 0,
    record: { win: 0, loss: 0, draw: 0 },
    subsFor: {},
    subsAgainst: {},
    byBelt: {},
    byPartner: {},
    positions: Object.fromEntries(POSITIONS.map((p) => [p, { won: 0, struggled: 0 }])),
    takedowns: 0,
    sweeps: 0,
    passes: 0,
    intensity: [],
    days: {},
    hardStreak: 0,
  }
  const thisWeek = startOfWeek(now)
  for (const x of sorted) {
    const t = new Date(x.date).getTime()
    s.minutes += x.duration ?? 0
    if (now - t < 30 * DAY) s.monthMinutes += x.duration ?? 0
    if (t >= thisWeek) s.weekSessions++
    s.days[x.date.slice(0, 10)] = (s.days[x.date.slice(0, 10)] ?? 0) + (x.duration ?? 60)
    if (x.intensity) s.intensity.push({ date: x.date, value: x.intensity })
    for (const r of x.rounds ?? []) {
      s.rounds++
      s.record[r.result ?? 'draw']++
      if (r.result === 'win' && r.submission) bump(s.subsFor, r.submission)
      if (r.result === 'loss' && r.submission) bump(s.subsAgainst, r.submission)
      const belt = r.partnerBelt || 'unknown'
      s.byBelt[belt] ??= { win: 0, loss: 0, draw: 0 }
      s.byBelt[belt][r.result ?? 'draw']++
      const key = r.partnerUid || r.partnerName?.trim().toLowerCase()
      if (key) {
        s.byPartner[key] ??= { name: r.partnerName, uid: r.partnerUid, belt: r.partnerBelt, win: 0, loss: 0, draw: 0 }
        s.byPartner[key][r.result ?? 'draw']++
      }
      for (const p of r.wonAt ?? []) s.positions[p] && s.positions[p].won++
      for (const p of r.struggledAt ?? []) s.positions[p] && s.positions[p].struggled++
      s.takedowns += r.takedowns ?? 0
      s.sweeps += r.sweeps ?? 0
      s.passes += r.passes ?? 0
    }
  }
  for (const x of sorted) {
    if ((x.intensity ?? 0) >= 8) s.hardStreak++
    else break
  }
  // Consecutive weeks (including this one) with at least one session.
  let streak = 0
  for (let w = thisWeek; ; w -= 7 * DAY) {
    if (sorted.some((x) => {
      const t = new Date(x.date).getTime()
      return t >= w && t < w + 7 * DAY
    })) streak++
    else if (w !== thisWeek) break
    if (streak > 520) break
  }
  s.streakWeeks = streak
  for (const p of Object.values(s.positions)) {
    const total = p.won + p.struggled
    p.score = total ? Math.round((p.won / total) * 100) : null
  }
  s.subRate = s.rounds ? Math.round((s.record.win / s.rounds) * 100) : 0
  s.topSubsFor = top(s.subsFor)
  s.topSubsAgainst = top(s.subsAgainst)
  return s
}

const SUB_DEFENSE = {
  'Rear naked choke': 'Hand fighting from back control: two-on-one the choking arm, chin down, and escape to the side of the bottom hook.',
  Armbar: 'Elbow-in, thumbs-up hitchhiker escape. Stack before the hips are tight and never leave an arm posted across the center line.',
  Triangle: 'Posture first, elbow inside the leg, then step up and angle toward the trapped arm side to stack.',
  Kimura: 'Grab your own belt or pants, keep the elbow tight to your ribs, and turn into your opponent before the shoulder rotates.',
  Guillotine: 'Hand-fight the choking arm, turn your chin toward their elbow, and walk to the side of the choking arm to relieve the pressure.',
  Darce: 'Keep your near elbow tight and avoid putting your head outside their arm when shooting or turtling.',
  'Heel hook': 'Clear the knee line first, hide your heel, and turn with the opponent rather than against the lock.',
  Kneebar: 'Turn your knee toward the mat, chase their hips, and get your knee below their hip line.',
  Omoplata: 'Roll forward through the shoulder early or posture and grab the far hip before they sit up.',
  'Arm triangle': 'Protect the near-side arm in side control and keep your elbow inside — turn into them before the head-and-arm locks in.',
  'Bow and arrow': 'Stop the collar grip early and turn toward the side of the collar to keep your back off the mat.',
}

const POSITION_DRILLS = {
  Standing: 'Daily 10-minute takedown entries plus sprawl reps. Start rounds standing twice a week.',
  'Closed guard': 'Drill posture breaks to hip bump / kimura / guillotine chains — 3 sets of 10 each side.',
  'Open guard': 'Guard retention flow drill: partner passes at 50%, you re-guard with frames and inversions for 3-minute rounds.',
  'Half guard': 'Get the underhook and head inside. Positional sparring from half guard bottom, reset on sweep or pass.',
  Passing: 'Pressure pass and toreando chains. Positional sparring: 1 minute to pass, reset on sweep.',
  'Side control': 'Frames + shrimp + re-guard escapes, then underhook to knees. Start 5 rounds a week from bottom side control.',
  Mount: 'Elbow-knee and trap-and-roll escapes. Top: high mount to armbar/cross collar transitions.',
  Back: 'Back escape priorities: protect the neck, clear the bottom hook, turn into the guard.',
  'Leg entanglements': 'Learn ashi garami and 50/50 basics with tap-early partners. Focus on clearing the knee line.',
  Turtle: 'Sit-outs, Granby rolls, and peek-outs. Top: seatbelt and hooks from turtle.',
}

export function insights(s, profile) {
  const out = []
  if (!s.sessions) {
    return [{ tag: 'Start', title: 'Log your first session', body: 'Every round you log makes your stats, opponent analytics, and coaching smarter. It takes 30 seconds — or use voice.' }]
  }
  if (s.streakWeeks >= 3) out.push({ tag: 'Consistency', title: `${s.streakWeeks}-week streak 🔥`, body: 'Consistency beats talent. Keep at least two sessions a week to hold the streak.' })
  else out.push({ tag: 'Consistency', title: 'Build the habit', body: 'Aim for two to three sessions a week for the next month. Book them like appointments.' })

  const [worstSub, worstCount] = s.topSubsAgainst[0] ?? []
  if (worstSub && worstCount >= 2) {
    out.push({ tag: 'Defense', title: `You’ve been caught by ${worstSub.toLowerCase()}s ${worstCount} times`, body: SUB_DEFENSE[worstSub] ?? `Ask your coach for a ${worstSub.toLowerCase()} defense sequence and drill it for 10 minutes before rolling this week.` })
  }
  const scored = Object.entries(s.positions).filter(([, p]) => p.score != null && p.won + p.struggled >= 2)
  const weakest = scored.sort((a, b) => a[1].score - b[1].score)[0]
  const strongest = scored.sort((a, b) => b[1].score - a[1].score)[0]
  if (weakest && weakest[1].score < 50) out.push({ tag: 'Position', title: `${weakest[0]} is leaking (${weakest[1].score}%)`, body: POSITION_DRILLS[weakest[0]] })
  if (strongest && strongest[1].score >= 60) out.push({ tag: 'Strength', title: `${strongest[0]} is your A-game (${strongest[1].score}%)`, body: 'Build chains that funnel your rounds into this position — it’s where you win.' })

  const [bestSub] = s.topSubsFor[0] ?? []
  if (bestSub) out.push({ tag: 'Offense', title: `${bestSub} is your go-to finish`, body: 'Add one setup and one follow-up for it so good partners can’t just defend the obvious entry.' })

  const higher = ['purple', 'brown', 'black'].filter((b) => b !== profile?.belt)
  const vsHigher = higher.reduce((acc, b) => ({ win: acc.win + (s.byBelt[b]?.win ?? 0), loss: acc.loss + (s.byBelt[b]?.loss ?? 0) }), { win: 0, loss: 0 })
  if (vsHigher.win + vsHigher.loss >= 3) {
    out.push({ tag: 'Opponents', title: `Vs. upper belts: ${vsHigher.win}–${vsHigher.loss}`, body: vsHigher.loss > vsHigher.win * 3 ? 'Totally normal. Set a goal for those rounds: survive 3 minutes without being passed, then 5.' : 'You’re hanging with upper belts — ask for honest feedback after rounds.' })
  }
  if (s.hardStreak >= 3) out.push({ tag: 'Recovery', title: `${s.hardStreak} hard sessions in a row`, body: 'Schedule a drilling or flow-roll day. Longevity is a skill — injuries cost more mat time than easy days.' })
  if (s.rounds && s.takedowns === 0 && s.sessions >= 4) out.push({ tag: 'Standing', title: 'No takedowns logged yet', body: POSITION_DRILLS.Standing })
  return out
}

const TOPICS = [
  [/escape|stuck|bottom|side control|mount/i, (s) => `Escapes come from frames before movement. ${POSITION_DRILLS['Side control']} ${s.positions.Mount?.score != null ? `Your mount score right now is ${s.positions.Mount.score}%.` : ''}`],
  [/guard|retention|passed/i, () => POSITION_DRILLS['Open guard']],
  [/takedown|wrestl|stand/i, () => POSITION_DRILLS.Standing],
  [/cardio|gas|tired|conditioning/i, () => 'Most “cardio” problems are tension problems. Breathe out on effort, frame instead of push, and add two 20-minute zone-2 sessions a week.'],
  [/comp|tournament|compete/i, (s) => `For comp prep: 6 weeks out, raise intensity to 2 hard sessions a week, drill your A-game entries daily, and taper the final week. Your best finish so far: ${s.topSubsFor[0]?.[0] ?? 'log some rounds so I can tell'}.`],
  [/sub|finish|tap/i, (s) => (s.topSubsFor.length ? `You finish most with ${s.topSubsFor.map(([k, v]) => `${k} (${v})`).join(', ')}. You get caught most by ${s.topSubsAgainst.map(([k, v]) => `${k} (${v})`).join(', ') || 'nothing yet'}.` : 'Log rounds with the submission used and I’ll break down your finishes and leaks.')],
  [/belt|promot/i, (s) => `You’ve logged ${s.sessions} sessions and ${Math.round(s.minutes / 60)} mat hours. Promotions come from consistency and how you roll with your coach’s upper belts — keep showing up.`],
]

export function coachReply(question, s, profile) {
  for (const [re, fn] of TOPICS) if (re.test(question)) return fn(s, profile)
  const tips = insights(s, profile)
  return `Here’s what stands out from your training: ${tips.slice(0, 2).map((t) => `${t.title} — ${t.body}`).join(' ')}`
}

const NUMBER_WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, a: 1, an: 1 }
const num = (w) => (/^\d+$/.test(w) ? +w : NUMBER_WORDS[w?.toLowerCase()])

// "Rolled 6 rounds for 90 minutes, hit 2 armbars and got caught in a triangle" → partial session.
export function parseVoice(text) {
  const t = text.toLowerCase()
  const out = { notes: text, rounds: [] }
  const mins = t.match(/(\d+|an?|one|two)\s*(hour|hr|minute|min)/)
  if (mins) out.duration = mins[2].startsWith('h') ? num(mins[1]) * 60 : num(mins[1])
  if (/open mat/.test(t)) out.type = 'Open mat'
  else if (/private/.test(t)) out.type = 'Private'
  else if (/drill/.test(t)) out.type = 'Drilling'
  else if (/class/.test(t)) out.type = 'Class'
  if (/no[- ]?gi/.test(t)) out.gi = 'No-Gi'
  const intensity = t.match(/intensity\s*(\d+)/) ?? (/(hard|brutal|tough)/.test(t) ? [0, 8] : /(easy|light|flow)/.test(t) ? [0, 4] : null)
  if (intensity) out.intensity = +intensity[1]
  for (const sub of SUBMISSIONS) {
    const name = sub.toLowerCase().replace(/ choke$/, '')
    const re = new RegExp(`(hit|got|landed|finished|caught (?:him|her|them) (?:in|with)(?: an?)?)\\s+(\\w+\\s+)?${name}`, 'g')
    for (const m of t.matchAll(re)) {
      const count = num(m[2]?.trim()) || 1
      for (let i = 0; i < count; i++) out.rounds.push({ result: 'win', submission: sub })
    }
    const lossRe = new RegExp(`(caught in|tapped (?:to|by|with)|got (?:tapped|caught) (?:by|with|in)(?: an?)?)\\s+(?:a|an)?\\s*${name}`, 'g')
    for (const _ of t.matchAll(lossRe)) out.rounds.push({ result: 'loss', submission: sub })
  }
  const rounds = t.match(/(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s*rounds?/)
  const total = rounds ? num(rounds[1]) : 0
  while (out.rounds.length < total) out.rounds.push({ result: 'draw' })
  return out
}
