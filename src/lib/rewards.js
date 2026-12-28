// Grapplr Rewards points: earn for confirmed training, spend in the app. No cash value, no transfers.
// The live database enforces these rules in supabase/rewards.sql; the demo mirrors them here.

export const RULES = {
  pointsPerSession: 10,
  dailySessions: 2,
  pairPerWeek: 3,
  confirmsPerDay: 5,
  minMinutes: 20,
  windowDays: 7,
  codeDays: 60,
}

export const PLATFORM_ITEMS = [
  { id: 'badge-mat-rat', kind: 'badge', title: 'Mat Rat', description: 'You keep showing up.', cost: 50, icon: '🐀' },
  { id: 'badge-open-mat', kind: 'badge', title: 'Open Mat Regular', description: 'Never misses open mat.', cost: 150, icon: '🥋' },
  { id: 'badge-iron-lungs', kind: 'badge', title: 'Iron Lungs', description: 'Still rolling when everyone else is sitting out.', cost: 300, icon: '🫁' },
  { id: 'featured-7', kind: 'featured', title: 'Featured profile · 7 days', description: 'Show up first in nearby members’ Discover deck for a week.', cost: 200, days: 7, icon: '⭐' },
]

const DAY = 86400e3
const dayNum = (iso) => Math.floor(new Date(`${iso}T00:00:00Z`).getTime() / DAY)
export const todayIso = () => new Date().toISOString().slice(0, 10)

// Why a session can't be sent for points yet, or '' if it can.
export function sessionProblem(session) {
  if (!session?.date) return 'This session has no date.'
  const age = dayNum(todayIso()) - dayNum(session.date)
  if (age > RULES.windowDays || age < -1) return `Only sessions from the last ${RULES.windowDays} days can earn points.`
  if ((Number(session.duration) || 0) < RULES.minMinutes) return `Sessions need to be at least ${RULES.minMinutes} minutes to earn points.`
  return ''
}

// Points a confirmation earns given the member's earlier confirmed claims. Same order as decide_session_points.
export function pointsFor(claim, confirmed) {
  const earning = confirmed.filter((c) => c.uid === claim.uid && c.status === 'confirmed' && c.points > 0)
  if (earning.filter((c) => c.day === claim.day).length >= RULES.dailySessions) return { points: 0, note: 'daily cap' }
  if (claim.confirmerUid) {
    const pair = earning.filter((c) => c.confirmerUid === claim.confirmerUid)
    if (pair.some((c) => c.day === claim.day)) return { points: 0, note: 'same partner today' }
    if (pair.filter((c) => Math.abs(dayNum(c.day) - dayNum(claim.day)) <= 6).length >= RULES.pairPerWeek) return { points: 0, note: 'same partner this week' }
  }
  return { points: RULES.pointsPerSession, note: '' }
}

export const NOTE_LABEL = {
  'daily cap': `Confirmed, but you’d already earned points for ${RULES.dailySessions} sessions that day.`,
  'same partner today': 'Confirmed, but this partner already confirmed a session for you that day.',
  'same partner this week': `Confirmed, but this partner already confirmed ${RULES.pairPerWeek} sessions for you that week.`,
}

export const STATUS_LABEL = {
  pending: 'Waiting on confirmation',
  confirmed: 'Confirmed',
  declined: 'Not confirmed',
  expired: 'Request expired',
}

// The live site may run before supabase/rewards.sql has been applied. Treat that as "not switched on yet".
export const isRewardsOff = (err) =>
  err?.code === 'PGRST202' || err?.code === 'PGRST205' || err?.code === '42P01' || err?.code === '42883' || /could not find the (function|table)/i.test(err?.message ?? '')

export const makeCode = () => {
  const chars = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => chars[b % chars.length]).join('')
}
