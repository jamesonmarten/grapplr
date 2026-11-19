import { SEED_GYMS, SEED_PROFILES, seedEvents } from './seed.js'

const KEY = 'grapplr:demo:v1'
const threadListeners = new Map()
const pendingReplies = new Set()
let authListener = null

function load() {
  const raw = localStorage.getItem(KEY)
  if (raw) {
    try {
      return JSON.parse(raw)
    } catch {
      // corrupted storage: fall through and reseed
    }
  }
  const db = {
    session: null,
    profiles: Object.fromEntries(SEED_PROFILES.map((p) => [p.uid, p])),
    gyms: SEED_GYMS,
    events: seedEvents(),
    likes: [],
    passes: {},
    threads: {},
  }
  save(db)
  return db
}

const save = (db) => localStorage.setItem(KEY, JSON.stringify(db))
const newId = (prefix) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

export const mode = 'demo'

export function resetDemo() {
  localStorage.removeItem(KEY)
  window.location.assign('/')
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

export const signInWithGoogle = async () => setSession({ uid: 'u-demo', email: 'you@grapplr.org', name: '' })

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
export const listGyms = async () => load().gyms
export const getGym = async (id) => load().gyms.find((g) => g.id === id) ?? null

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
