import { DEFAULT_SCHEDULES, SEED_GYMS, SEED_POSTS, SEED_PROFILES, SEED_RATINGS, SEED_SPOTS, seedEvents } from './seed.js'
import { GYM_DEMO_PATH, isGymDemo } from './gymDemo.js'
import { makeCode, PLATFORM_ITEMS, pointsFor, RULES, sessionProblem } from './rewards.js'

const KEY = isGymDemo ? 'grapplr:gym-demo:v1' : 'grapplr:demo:v4'
const storage = isGymDemo ? sessionStorage : localStorage
const guest = { uid: 'demo-gym-guest', email: 'guest@grapplr.invalid', name: 'Demo Athlete' }
const guestProfile = {
  uid: guest.uid, name: guest.name, role: 'member', gymId: 'g-longwood', city: 'Longwood, FL',
  lat: 28.7, lng: -81.35, belt: 'blue', stripes: 1, years: 3, weight: '170–190 lb',
  disciplines: ['BJJ'], focus: ['Gi', 'Drilling'], availability: ['Evenings', 'Weekends'],
}
const threadListeners = new Map()
const pendingReplies = new Set()
const spotListeners = new Set()
const requestListeners = new Set()
let authListener = null

function load() {
  const raw = storage.getItem(KEY)
  if (raw) {
    try {
      const db = JSON.parse(raw)
      db.spots ??= SEED_SPOTS
      db.requests ??= []
      db.prices ??= []
      db.sessions ??= []
      db.posts ??= SEED_POSTS
      db.schedules ??= {}
      db.checkins ??= []
      db.claims ??= []
      db.rewards ??= freshRewards()
      // Keep demo athletes' headshots in sync with the current seed (photos were upgraded).
      const seedPhotos = new Map(SEED_PROFILES.map((p) => [p.uid, p]))
      for (const p of Object.values(db.profiles)) {
        const s = p.seed && seedPhotos.get(p.uid)
        if (s) Object.assign(p, { photo: s.photo, photoCredit: s.photoCredit })
      }
      return db
    } catch {
      // corrupted storage: fall through and reseed
    }
  }
  const db = {
    session: isGymDemo ? guest : null,
    profiles: Object.fromEntries((isGymDemo ? [guestProfile, ...SEED_PROFILES] : SEED_PROFILES).map((p) => [p.uid, p])),
    gyms: SEED_GYMS,
    events: seedEvents(),
    likes: [],
    passes: {},
    threads: {},
    ratings: SEED_RATINGS,
    blocks: [],
    reports: [],
    spots: SEED_SPOTS,
    requests: [],
    prices: [],
    sessions: [],
    posts: SEED_POSTS,
    schedules: {},
    checkins: [],
    claims: [],
    rewards: freshRewards(),
  }
  save(db)
  return db
}

const save = (db) => storage.setItem(KEY, JSON.stringify(db))
const newId = (prefix) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

export const mode = 'demo'

export function resetDemo() {
  storage.removeItem(KEY)
  window.location.assign(isGymDemo ? GYM_DEMO_PATH : '/')
}

// Auth
function setSession(user) {
  const db = load()
  db.session = user
  save(db)
  authListener?.(user)
  return user
}

export function onAuthChange(cb) {
  authListener = cb
  cb(load().session)
  return () => {
    if (authListener === cb) authListener = null
  }
}

export const signInWithSocial = async () => setSession({ uid: 'u-demo', email: 'you@grapplr.org', name: '' })

export async function signInWithEmail(email) {
  const uid = 'u-' + email.toLowerCase().replace(/[^a-z0-9]/g, '')
  return setSession({ uid, email, name: '' })
}

export const signUpWithEmail = signInWithEmail
export const signOut = async () => setSession(null)

// Profiles
export const getProfile = async (uid) => load().profiles[uid] ?? null
export const listProfiles = async () => Object.values(load().profiles)

export async function saveProfile(uid, data) {
  const db = load()
  db.profiles[uid] = { ...db.profiles[uid], ...data, uid }
  save(db)
  return db.profiles[uid]
}

// Matching
export async function getSwipedIds(uid) {
  const db = load()
  return [...db.likes.filter((l) => l.from === uid).map((l) => l.to), ...(db.passes[uid] ?? [])]
}

export async function swipe(uid, targetUid, liked) {
  const db = load()
  if (!liked) {
    db.passes[uid] = [...(db.passes[uid] ?? []), targetUid]
    save(db)
    return { match: false }
  }
  db.likes.push({ from: uid, to: targetUid, at: Date.now() })
  const likedBack = () => db.likes.some((l) => l.from === targetUid && l.to === uid)
  if (db.profiles[targetUid]?.likesYou && !likedBack()) db.likes.push({ from: targetUid, to: uid, at: Date.now() })
  save(db)
  return { match: likedBack() }
}

export async function getMatches(uid) {
  const db = load()
  const mine = new Set(db.likes.filter((l) => l.from === uid).map((l) => l.to))
  const ids = new Set(db.likes.filter((l) => l.to === uid && mine.has(l.from)).map((l) => l.from))
  return [...ids].map((id) => db.profiles[id]).filter(Boolean)
}

// Gyms
export const listFeatured = async () => (load().featured ?? []).filter((f) => f.until > Date.now()).map((f) => f.gymId)

export const claimProfileReward = async () => 0
export const getGymStats = async () => []

export async function getFeaturedInfo(gymId) {
  const f = (load().featured ?? []).find((x) => x.gymId === gymId && x.until > Date.now())
  return f ? { paid: true, freeUntil: null } : null
}

// Local preview of a paid Featured listing (dev only; production uses Stripe).
export async function featureGym(gymId) {
  const db = load()
  db.featured = [...(db.featured ?? []).filter((f) => f.gymId !== gymId), { gymId, until: Date.now() + 30 * 864e5 }]
  save(db)
}
export const listGyms = async () => load().gyms
export const getGym = async (id) => load().gyms.find((g) => g.id === id) ?? null

export async function updateGym(uid, id, patch) {
  const db = load()
  const gym = db.gyms.find((g) => g.id === id && g.ownerUid === uid)
  if (!gym) throw new Error('Only the gym owner can edit this listing.')
  Object.assign(gym, patch)
  save(db)
  return gym
}

export async function createGym(uid, data) {
  const db = load()
  const gym = { ...data, id: newId('g'), ownerUid: uid, createdAt: Date.now() }
  db.gyms.push(gym)
  save(db)
  return gym
}

// Events
export const listEvents = async () => load().events

export async function createEvent(uid, data) {
  const db = load()
  const event = { ...data, id: newId('e'), hostUid: uid, rsvps: [uid], createdAt: Date.now() }
  db.events.push(event)
  save(db)
  return event
}

export async function toggleRsvp(eventId, uid, going) {
  const db = load()
  const event = db.events.find((e) => e.id === eventId)
  if (!event) return
  event.rsvps = going ? [...new Set([...(event.rsvps ?? []), uid])] : (event.rsvps ?? []).filter((id) => id !== uid)
  save(db)
}

// Ratings
export const listRatings = async (uid) => load().ratings.filter((r) => r.to === uid)
export const listRecentRatings = async () => [...load().ratings].sort((a, b) => b.at - a.at).slice(0, 200)

export async function rate(from, to, stars, note) {
  const db = load()
  db.ratings = [...db.ratings.filter((r) => !(r.from === from && r.to === to)), { from, to, stars, note, at: Date.now() }]
  save(db)
}

// Safety
export async function listBlocks(uid) {
  return load()
    .blocks.filter((b) => b.from === uid || b.to === uid)
    .map((b) => (b.from === uid ? b.to : b.from))
}

export async function block(from, to) {
  const db = load()
  db.blocks.push({ from, to, at: Date.now() })
  save(db)
}

export async function report(from, to, reason, details) {
  const db = load()
  db.reports.push({ from, to, reason, details, at: Date.now() })
  save(db)
}

export async function deleteAccount(uid) {
  const db = load()
  delete db.profiles[uid]
  delete db.passes[uid]
  db.likes = db.likes.filter((l) => l.from !== uid && l.to !== uid)
  db.ratings = db.ratings.filter((r) => r.from !== uid && r.to !== uid)
  save(db)
  await signOut()
}

// Training log
export const listSessions = async (uid) => load().sessions.filter((s) => s.uid === uid)

export async function saveSession(uid, data) {
  const db = load()
  const session = { ...data, id: data.id ?? newId('t'), uid, at: data.at ?? Date.now() }
  db.sessions = [...db.sessions.filter((s) => s.id !== session.id), session]
  save(db)
  return session
}

export async function deleteSession(uid, id) {
  const db = load()
  db.sessions = db.sessions.filter((s) => !(s.id === id && s.uid === uid))
  save(db)
}

// Social posts (realtime)
const postListeners = new Set()
const emitPosts = () => postListeners.forEach((fn) => fn())

export function subscribePosts(cb) {
  const emit = () => cb([...load().posts].sort((a, b) => b.at - a.at).slice(0, 100))
  postListeners.add(emit)
  emit()
  return () => postListeners.delete(emit)
}

export async function createPost(uid, data) {
  const db = load()
  const post = { ...data, id: newId('post'), uid, at: Date.now(), reactions: {}, comments: [] }
  db.posts.push(post)
  save(db)
  emitPosts()
  return post
}

export async function toggleReaction(postId, uid, on) {
  const db = load()
  const post = db.posts.find((p) => p.id === postId)
  if (!post) return
  post.reactions ??= {}
  if (on) post.reactions[uid] = true
  else delete post.reactions[uid]
  save(db)
  emitPosts()
}

export async function addComment(postId, uid, text) {
  const db = load()
  const post = db.posts.find((p) => p.id === postId)
  if (!post) return
  ;(post.comments ??= []).push({ id: newId('c'), uid, text, at: Date.now() })
  save(db)
  emitPosts()
}

export async function deletePost(postId, uid) {
  const db = load()
  db.posts = db.posts.filter((p) => !(p.id === postId && p.uid === uid))
  save(db)
  emitPosts()
}

// Gym schedule + check-ins
export const getSchedule = async (gymId) => load().schedules[gymId] ?? DEFAULT_SCHEDULES[gymId] ?? []

export async function saveSchedule(gymId, classes) {
  const db = load()
  db.schedules[gymId] = classes
  save(db)
}

export async function listCheckins(gymId, day) {
  return load().checkins.filter((c) => c.gymId === gymId && c.day === day)
}

export async function checkIn(uid, gymId, day) {
  const db = load()
  if (!db.checkins.some((c) => c.uid === uid && c.gymId === gymId && c.day === day)) {
    db.checkins.push({ uid, gymId, day, at: Date.now() })
    save(db)
  }
}

// Gym pricing (member-reported)
export const listGymPrices = async (gymId) => load().prices.filter((p) => p.gymId === gymId).sort((a, b) => b.at - a.at)

export async function reportGymPrice(uid, gymId, data) {
  const db = load()
  const entry = { ...data, gymId, uid, at: Date.now() }
  db.prices.push(entry)
  save(db)
  return entry
}

// Training spots (realtime)
const visibleSpots = (db, uid) => db.spots.filter((s) => s.status === 'approved' || s.hostUid === uid)
const emitSpots = () => spotListeners.forEach((fn) => fn())

export function subscribeSpots(uid, cb) {
  const emit = () => cb(visibleSpots(load(), uid))
  spotListeners.add(emit)
  emit()
  return () => spotListeners.delete(emit)
}

export async function createSpot(uid, data) {
  const db = load()
  const spot = { ...data, id: newId('s'), hostUid: uid, status: 'pending', createdAt: Date.now() }
  db.spots.push(spot)
  save(db)
  emitSpots()
  // Simulates the moderation queue so the demo shows a spot going live in real time.
  setTimeout(() => {
    const next = load()
    const s = next.spots.find((x) => x.id === spot.id)
    if (s) s.status = 'approved'
    save(next)
    emitSpots()
  }, 4000)
  return spot
}

// Training requests (realtime)
const emitRequests = () => requestListeners.forEach((fn) => fn())

// Demo hosts "respond" a few seconds after a request so the realtime flow is visible.
function acceptSeeded() {
  const db = load()
  const due = db.requests.filter((r) => r.status === 'pending' && db.profiles[r.hostUid]?.seed && Date.now() - r.at > 2500)
  if (!due.length) return
  due.forEach((r) => (r.status = 'accepted'))
  save(db)
  emitRequests()
}

export function subscribeRequests(uid, cb) {
  const emit = () => {
    const { requests } = load()
    cb({ sent: requests.filter((r) => r.from === uid), received: requests.filter((r) => r.hostUid === uid) })
  }
  requestListeners.add(emit)
  emit()
  const timer = setInterval(acceptSeeded, 1000)
  return () => {
    clearInterval(timer)
    requestListeners.delete(emit)
  }
}

export async function requestTraining(uid, data) {
  const db = load()
  const req = { ...data, id: newId('r'), from: uid, status: 'pending', at: Date.now() }
  db.requests.push(req)
  save(db)
  emitRequests()
  return req
}

export async function respondRequest(id, status) {
  const db = load()
  const req = db.requests.find((r) => r.id === id)
  if (!req) return
  req.status = status
  save(db)
  emitRequests()
}

// Gym claims. The demo approves instantly; production claims wait for manual verification.
export const getGymDemand = async (gymId) => load().requests.filter((r) => r.placeId === gymId).length
export const getMyClaim = async (uid, gymId) => load().claims.find((c) => c.uid === uid && c.gymId === gymId) ?? null

export async function claimGym(uid, gym, details) {
  const db = load()
  const claim = { ...details, id: newId('claim'), gymId: gym.id, gymName: gym.name, uid, status: 'approved', at: Date.now() }
  db.claims.push(claim)
  db.gyms = [...db.gyms.filter((g) => g.id !== gym.id), { id: gym.id, ownerUid: uid, claimedAt: Date.now() }]
  db.requests.forEach((r) => {
    if (r.placeId === gym.id && !r.hostUid) r.hostUid = uid
  })
  save(db)
  emitRequests()
  return claim
}

// Messages
const notify = (threadId) => threadListeners.get(threadId)?.forEach((fn) => fn())

export function subscribeMessages(threadId, cb) {
  const emit = () => cb([...(load().threads[threadId] ?? [])])
  const set = threadListeners.get(threadId) ?? new Set()
  set.add(emit)
  threadListeners.set(threadId, set)
  emit()
  return () => set.delete(emit)
}

function pushMessage(threadId, from, text) {
  const db = load()
  ;(db.threads[threadId] ??= []).push({ id: newId('m'), from, text, at: Date.now() })
  save(db)
  notify(threadId)
  return db
}

export async function sendMessage(threadId, from, text) {
  const db = pushMessage(threadId, from, text)
  const otherUid = threadId.split('_').find((id) => id !== from)
  const other = db.profiles[otherUid]
  const hasReplied = db.threads[threadId].some((m) => m.from === otherUid)
  if (other?.seed && !hasReplied && !pendingReplies.has(threadId)) {
    pendingReplies.add(threadId)
    setTimeout(() => {
      pendingReplies.delete(threadId)
      pushMessage(threadId, otherUid, other.reply ?? "Oss! I'm in — let's get some rounds in this week.")
    }, 1400)
  }
}

// Rewards points (demo). Seed athletes confirm on their own after a moment so the flow can be tried end to end.
function freshRewards() {
  return {
    claims: [],
    ledger: [],
    redemptions: [],
    seededFor: [],
    items: [
      ...PLATFORM_ITEMS.map((i) => ({ ...i, gymId: null, active: true })),
      { id: 'perk-longwood-dropin', kind: 'perk', gymId: 'g-longwood', title: 'Free drop-in for a friend', description: 'Bring a friend to any class, on us.', cost: 100, stock: null, icon: '🤝', active: true },
      { id: 'perk-longwood-rashguard', kind: 'perk', gymId: 'g-longwood', title: '10% off a rashguard', description: 'At the front desk.', cost: 150, stock: 20, icon: '👕', active: true },
    ],
  }
}
const rewardListeners = new Set()
const emitRewards = () => rewardListeners.forEach((fn) => fn())
const balanceOf = (db, uid) => db.rewards.ledger.filter((l) => l.uid === uid).reduce((n, l) => n + l.delta, 0)
const demoGymStaff = (db, uid, gymId) => !!gymId && db.gyms.some((g) => g.id === gymId && g.ownerUid === uid)
const rewardsFail = (message) => {
  throw new Error(message)
}

function rewardsState(db, uid) {
  const r = db.rewards
  const now = Date.now()
  const mine = r.ledger.filter((l) => l.uid === uid)
  const todayIso = new Date().toISOString().slice(0, 10)
  return {
    points: {
      balance: mine.reduce((n, l) => n + l.delta, 0),
      earned: mine.filter((l) => l.delta > 0).reduce((n, l) => n + l.delta, 0),
      spent: -mine.filter((l) => l.delta < 0).reduce((n, l) => n + l.delta, 0),
      todaySessions: r.claims.filter((c) => c.uid === uid && c.day === todayIso && c.status === 'confirmed' && c.points > 0).length,
    },
    mine: r.claims.filter((c) => c.uid === uid),
    toConfirm: r.claims.filter((c) => c.uid !== uid && (c.confirmerUid === uid || demoGymStaff(db, uid, c.gymId))),
    redemptions: r.redemptions.filter((x) => x.uid === uid || demoGymStaff(db, uid, x.gymId)).map((x) => (x.expiresAt && x.expiresAt < now && x.status === 'issued' ? { ...x, status: 'expired' } : x)),
  }
}

export function subscribeRewards(uid, cb) {
  const db = load()
  if (!db.rewards.seededFor.includes(uid)) {
    // One teammate asks you to confirm their session so you can try the confirmer side too.
    const day = new Date(Date.now() - 864e5).toISOString().slice(0, 10)
    db.rewards.claims.push({ id: newId('rc'), sessionId: null, uid: 'p-sara', confirmerUid: uid, gymId: null, day, status: 'pending', points: 0, note: '', summary: { type: 'Open mat', duration: 90, gymName: 'Longwood Jiu-Jitsu Collective' }, requestedAt: Date.now() })
    db.rewards.seededFor.push(uid)
    save(db)
  }
  const emit = () => cb(rewardsState(load(), uid))
  rewardListeners.add(emit)
  emit()
  return () => rewardListeners.delete(emit)
}

function decideDemo(db, claim, by, approve) {
  if (!approve) Object.assign(claim, { status: 'declined', decidedAt: Date.now(), decidedBy: by })
  else {
    const { points, note } = pointsFor(claim, db.rewards.claims.filter((c) => c.id !== claim.id))
    Object.assign(claim, { status: 'confirmed', points, note, decidedAt: Date.now(), decidedBy: by })
    if (points) db.rewards.ledger.push({ id: newId('pl'), uid: claim.uid, delta: points, reason: 'session', ref: claim.id, at: Date.now() })
  }
}

export async function requestSessionPoints(uid, sessionId, { partnerUid = null, gymId = null } = {}) {
  const db = load()
  const session = db.sessions.find((x) => x.id === sessionId && x.uid === uid)
  if (!session) rewardsFail('Session not found.')
  if (!partnerUid === !gymId) rewardsFail('Pick a training partner or your gym to confirm this session.')
  const problem = sessionProblem(session)
  if (problem) rewardsFail(problem)
  if (partnerUid === uid) rewardsFail('You can’t confirm your own session.')
  if (partnerUid && !db.profiles[partnerUid]) rewardsFail('That partner isn’t on Grapplr.')
  if (partnerUid && db.blocks.some((b) => [b.from, b.to].includes(uid) && [b.from, b.to].includes(partnerUid))) rewardsFail('That partner can’t confirm this session.')
  const gym = gymId && db.gyms.find((g) => g.id === gymId)
  if (gymId && gymId !== session.gymId) rewardsFail('Only the gym you trained at can confirm this session.')
  if (gymId && !gym) rewardsFail('This gym hasn’t claimed its Grapplr listing yet. Ask a training partner instead.')
  const existing = db.rewards.claims.find((c) => c.sessionId === sessionId)
  if (existing?.status === 'confirmed') rewardsFail('This session already earned its points.')
  if (existing?.status === 'pending') rewardsFail('This session is already waiting on a confirmation.')
  const claim = Object.assign(existing ?? { id: newId('rc') }, {
    sessionId, uid, confirmerUid: partnerUid, gymId, day: session.date, status: 'pending', points: 0, note: '',
    summary: { type: session.type, duration: Number(session.duration), gymName: session.gymName || gym?.name || '' }, requestedAt: Date.now(), decidedAt: null,
  })
  if (!existing) db.rewards.claims.push(claim)
  save(db)
  emitRewards()
  // Seed athletes, and seed gyms nobody owns in the demo, confirm after a moment.
  const autoConfirmer = partnerUid ? db.profiles[partnerUid]?.seed && partnerUid : !gym.ownerUid && `gym:${gymId}`
  if (autoConfirmer) {
    setTimeout(() => {
      const next = load()
      const c = next.rewards.claims.find((x) => x.id === claim.id)
      if (c?.status !== 'pending') return
      decideDemo(next, c, autoConfirmer, true)
      save(next)
      emitRewards()
    }, 1600)
  }
  return claim
}

export async function decideSessionPoints(uid, id, approve) {
  const db = load()
  const claim = db.rewards.claims.find((c) => c.id === id)
  if (!claim) rewardsFail('Request not found.')
  if (claim.uid === uid) rewardsFail('You can’t confirm your own session.')
  if (claim.confirmerUid !== uid && !demoGymStaff(db, uid, claim.gymId)) rewardsFail('This request isn’t yours to confirm.')
  if (claim.status !== 'pending') rewardsFail('This request was already answered.')
  if (approve && claim.confirmerUid) {
    const recent = db.rewards.claims.filter((c) => c.decidedBy === uid && c.confirmerUid === uid && c.status === 'confirmed' && c.decidedAt > Date.now() - 864e5)
    if (recent.length >= RULES.confirmsPerDay) rewardsFail(`You’ve confirmed ${RULES.confirmsPerDay} sessions in the last 24 hours. Try again tomorrow.`)
  }
  decideDemo(db, claim, uid, approve)
  save(db)
  emitRewards()
  return claim
}

export const listRewardItems = async () => load().rewards.items.filter((i) => i.active)
export const isRewardsStaff = async (uid, gymId) => demoGymStaff(load(), uid, gymId)

export async function redeemReward(uid, itemId) {
  const db = load()
  const item = db.rewards.items.find((i) => i.id === itemId && i.active)
  if (!item) rewardsFail('That reward isn’t available.')
  const mine = db.rewards.redemptions.filter((x) => x.uid === uid && x.itemId === itemId)
  if (item.kind === 'badge' && mine.length) rewardsFail('You already have this badge.')
  if (item.kind === 'perk' && mine.some((x) => x.status === 'issued' && x.expiresAt > Date.now())) rewardsFail('Use your current code for this perk first.')
  if (item.kind === 'perk' && item.stock != null && item.stock <= 0) rewardsFail('This perk is sold out.')
  const balance = balanceOf(db, uid)
  if (balance < item.cost) rewardsFail(`You need ${item.cost - balance} more points.`)
  const now = Date.now()
  const startsAt = item.kind === 'featured'
    ? Math.max(now, ...db.rewards.redemptions.filter((x) => x.uid === uid && x.kind === 'featured' && x.expiresAt > now).map((x) => x.expiresAt))
    : now
  if (item.kind === 'perk' && item.stock != null) item.stock--
  const redemption = {
    id: newId('rd'), uid, itemId, kind: item.kind, gymId: item.gymId ?? null, title: item.title, cost: item.cost,
    code: item.kind === 'perk' ? makeCode() : null, status: 'issued', startsAt,
    expiresAt: item.kind === 'featured' ? startsAt + item.days * 864e5 : item.kind === 'perk' ? now + RULES.codeDays * 864e5 : null, at: now,
  }
  db.rewards.redemptions.push(redemption)
  db.rewards.ledger.push({ id: newId('pl'), uid, delta: -item.cost, reason: 'redeem', ref: redemption.id, at: now })
  save(db)
  emitRewards()
  return redemption
}

export async function listFeaturedMembers() {
  const now = Date.now()
  return [...new Set(load().rewards.redemptions.filter((x) => x.kind === 'featured' && x.startsAt <= now && x.expiresAt > now).map((x) => x.uid))]
}

export async function listBadges(uid) {
  const db = load()
  return db.rewards.redemptions.filter((x) => x.uid === uid && x.kind === 'badge').map((x) => {
    const item = db.rewards.items.find((i) => i.id === x.itemId)
    return { id: x.itemId, title: x.title, icon: item?.icon ?? '' }
  })
}

export async function createPerk(uid, gymId, { title, description = '', cost, stock = null }) {
  const db = load()
  if (!demoGymStaff(db, uid, gymId)) rewardsFail('Only the gym’s owner can add perks.')
  const item = { id: newId('perk'), kind: 'perk', gymId, title, description, cost: Number(cost), stock: stock === '' || stock == null ? null : Number(stock), icon: '🎁', active: true, createdBy: uid }
  db.rewards.items.push(item)
  save(db)
  emitRewards()
  return item
}

export async function updatePerk(uid, id, patch) {
  const db = load()
  const item = db.rewards.items.find((i) => i.id === id && i.kind === 'perk')
  if (!item || !demoGymStaff(db, uid, item.gymId)) rewardsFail('Only the gym’s owner can change this perk.')
  Object.assign(item, patch)
  save(db)
  emitRewards()
  return item
}

export async function useRedemption(uid, code) {
  const db = load()
  const r = db.rewards.redemptions.find((x) => x.code === code.trim().toUpperCase())
  if (!r || !demoGymStaff(db, uid, r.gymId)) rewardsFail('No code like that for your gym.')
  if (r.uid === uid) rewardsFail('You can’t mark your own code as used.')
  if (r.status === 'used') rewardsFail('That code was already used.')
  if (r.expiresAt < Date.now()) rewardsFail('That code has expired.')
  Object.assign(r, { status: 'used', usedAt: Date.now(), usedBy: uid })
  save(db)
  emitRewards()
  return r
}
