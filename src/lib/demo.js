import { DEFAULT_SCHEDULES, SEED_GYMS, SEED_POSTS, SEED_PROFILES, SEED_RATINGS, SEED_SPOTS, seedEvents } from './seed.js'
import { GYM_DEMO_PATH, isGymDemo } from './gymDemo.js'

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
