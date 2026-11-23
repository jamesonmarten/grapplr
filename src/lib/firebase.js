import { initializeApp } from 'firebase/app'
import { Capacitor } from '@capacitor/core'
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  signOut as fbSignOut,
  getAuth,
  indexedDBLocalPersistence,
  initializeAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth'
import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'

const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
})
// getAuth() hangs inside iOS WKWebView, so native builds skip the popup resolver.
const auth = Capacitor.isNativePlatform() ? initializeAuth(app, { persistence: indexedDBLocalPersistence }) : getAuth(app)
const db = getFirestore(app)
const withId = (d) => ({ ...d.data(), id: d.id })

export const mode = 'firebase'

// Auth
export const onAuthChange = (cb) =>
  onAuthStateChanged(auth, (u) => cb(u ? { uid: u.uid, email: u.email, name: u.displayName ?? '' } : null))
export const signInWithGoogle = () => signInWithPopup(auth, new GoogleAuthProvider())
export const signInWithEmail = (email, password) => signInWithEmailAndPassword(auth, email, password)
export const signUpWithEmail = (email, password) => createUserWithEmailAndPassword(auth, email, password)
export const signOut = () => fbSignOut(auth)

// Profiles
export async function getProfile(uid) {
  const snap = await getDoc(doc(db, 'profiles', uid))
  return snap.exists() ? { ...snap.data(), uid } : null
}

export async function listProfiles() {
  const snap = await getDocs(collection(db, 'profiles'))
  return snap.docs.map((d) => ({ ...d.data(), uid: d.id }))
}

export async function saveProfile(uid, data) {
  await setDoc(doc(db, 'profiles', uid), { ...data, uid }, { merge: true })
  return getProfile(uid)
}

// Matching
export async function getSwipedIds(uid) {
  const [likes, passes] = await Promise.all([
    getDocs(query(collection(db, 'likes'), where('from', '==', uid))),
    getDoc(doc(db, 'passes', uid)),
  ])
  return [...likes.docs.map((d) => d.data().to), ...(passes.data()?.ids ?? [])]
}

export async function swipe(uid, targetUid, liked) {
  if (!liked) {
    await setDoc(doc(db, 'passes', uid), { ids: arrayUnion(targetUid) }, { merge: true })
    return { match: false }
  }
  await setDoc(doc(db, 'likes', `${uid}_${targetUid}`), { from: uid, to: targetUid, at: Date.now() })
  const back = await getDoc(doc(db, 'likes', `${targetUid}_${uid}`))
  return { match: back.exists() }
}

export async function getMatches(uid) {
  const likes = collection(db, 'likes')
  const [sent, received] = await Promise.all([
    getDocs(query(likes, where('from', '==', uid))),
    getDocs(query(likes, where('to', '==', uid))),
  ])
  const liked = new Set(sent.docs.map((d) => d.data().to))
  const ids = received.docs.map((d) => d.data().from).filter((id) => liked.has(id))
  return (await Promise.all(ids.map(getProfile))).filter(Boolean)
}

// Gyms
export async function listGyms() {
  const snap = await getDocs(collection(db, 'gyms'))
  return snap.docs.map(withId)
}

export async function getGym(id) {
  const snap = await getDoc(doc(db, 'gyms', id))
  return snap.exists() ? withId(snap) : null
}

export async function createGym(uid, data) {
  const gym = { ...data, ownerUid: uid, createdAt: Date.now() }
  const ref = await addDoc(collection(db, 'gyms'), gym)
  return { ...gym, id: ref.id }
}

// Events
export async function listEvents() {
  const snap = await getDocs(collection(db, 'events'))
  return snap.docs.map(withId)
}

export async function createEvent(uid, data) {
  const event = { ...data, hostUid: uid, rsvps: [uid], createdAt: Date.now() }
  const ref = await addDoc(collection(db, 'events'), event)
  return { ...event, id: ref.id }
}

export const toggleRsvp = (eventId, uid, going) =>
  updateDoc(doc(db, 'events', eventId), { rsvps: going ? arrayUnion(uid) : arrayRemove(uid) })

// Ratings
export async function listRatings(uid) {
  const snap = await getDocs(query(collection(db, 'ratings'), where('to', '==', uid)))
  return snap.docs.map((d) => d.data())
}

export async function listRecentRatings() {
  const snap = await getDocs(query(collection(db, 'ratings'), orderBy('at', 'desc'), limit(200)))
  return snap.docs.map((d) => d.data())
}

export const rate = (from, to, stars, note) =>
  setDoc(doc(db, 'ratings', `${from}_${to}`), { from, to, stars, note, at: Date.now() })

// Safety
export async function listBlocks(uid) {
  const blocks = collection(db, 'blocks')
  const [mine, theirs] = await Promise.all([
    getDocs(query(blocks, where('from', '==', uid))),
    getDocs(query(blocks, where('to', '==', uid))),
  ])
  return [...mine.docs.map((d) => d.data().to), ...theirs.docs.map((d) => d.data().from)]
}

export const block = (from, to) => setDoc(doc(db, 'blocks', `${from}_${to}`), { from, to, at: Date.now() })

export const report = (from, to, reason, details) =>
  addDoc(collection(db, 'reports'), { from, to, reason, details, at: Date.now() })

export async function deleteAccount(uid) {
  const mine = await getDocs(query(collection(db, 'ratings'), where('from', '==', uid)))
  await Promise.all([
    ...mine.docs.map((d) => deleteDoc(d.ref)),
    deleteDoc(doc(db, 'passes', uid)),
    deleteDoc(doc(db, 'profiles', uid)),
  ])
  await deleteUser(auth.currentUser)
}

// Training log
export async function listSessions(uid) {
  const snap = await getDocs(query(collection(db, 'sessions'), where('uid', '==', uid)))
  return snap.docs.map(withId)
}

export async function saveSession(uid, data) {
  const { id, ...rest } = data
  const session = { ...rest, uid, at: rest.at ?? Date.now() }
  if (id) {
    await setDoc(doc(db, 'sessions', id), session)
    return { ...session, id }
  }
  const ref = await addDoc(collection(db, 'sessions'), session)
  return { ...session, id: ref.id }
}

export const deleteSession = (_uid, id) => deleteDoc(doc(db, 'sessions', id))

// Social posts. Comments live in a subcollection; reactions are a uid map on the post.
export function subscribePosts(cb) {
  const commentSubs = new Map()
  let posts = []
  const comments = {}
  const emit = () => cb(posts.map((p) => ({ ...p, comments: comments[p.id] ?? [] })))
  const unsub = onSnapshot(query(collection(db, 'posts'), orderBy('at', 'desc'), limit(100)), (snap) => {
    posts = snap.docs.map(withId)
    for (const p of posts) {
      if (commentSubs.has(p.id)) continue
      commentSubs.set(
        p.id,
        onSnapshot(query(collection(db, 'posts', p.id, 'comments'), orderBy('at')), (cs) => {
          comments[p.id] = cs.docs.map(withId)
          emit()
        }),
      )
    }
    emit()
  })
  return () => {
    unsub()
    commentSubs.forEach((u) => u())
  }
}

export async function createPost(uid, data) {
  const post = { ...data, uid, at: Date.now(), reactions: {} }
  const ref = await addDoc(collection(db, 'posts'), post)
  return { ...post, id: ref.id }
}

export const toggleReaction = (postId, uid, on) =>
  updateDoc(doc(db, 'posts', postId), { [`reactions.${uid}`]: on ? true : deleteField() })

export const addComment = (postId, uid, text) => addDoc(collection(db, 'posts', postId, 'comments'), { uid, text, at: Date.now() })

export const deletePost = (postId) => deleteDoc(doc(db, 'posts', postId))

// Gym schedule + check-ins
export async function getSchedule(gymId) {
  const snap = await getDoc(doc(db, 'schedules', gymId))
  return snap.exists() ? snap.data().classes ?? [] : []
}

export const saveSchedule = (gymId, classes) => setDoc(doc(db, 'schedules', gymId), { classes, updatedAt: Date.now() })

export async function listCheckins(gymId, day) {
  const snap = await getDocs(query(collection(db, 'checkins'), where('gymId', '==', gymId), where('day', '==', day)))
  return snap.docs.map(withId)
}

export const checkIn = (uid, gymId, day) => setDoc(doc(db, 'checkins', `${uid}_${gymId}_${day}`), { uid, gymId, day, at: Date.now() })

// Gym pricing (member-reported)
export async function listGymPrices(gymId) {
  const snap = await getDocs(query(collection(db, 'gymPrices'), where('gymId', '==', gymId)))
  return snap.docs.map(withId).sort((a, b) => b.at - a.at)
}

export async function reportGymPrice(uid, gymId, data) {
  const entry = { ...data, gymId, uid, at: Date.now() }
  await addDoc(collection(db, 'gymPrices'), entry)
  return entry
}

// Training spots: approved for everyone, plus your own pending ones (two listeners to satisfy rules).
export function subscribeSpots(uid, cb) {
  const spots = collection(db, 'spots')
  let approved = []
  let mine = []
  const emit = () => cb([...new Map([...approved, ...mine].map((s) => [s.id, s])).values()])
  const a = onSnapshot(query(spots, where('status', '==', 'approved')), (snap) => {
    approved = snap.docs.map(withId)
    emit()
  })
  const b = onSnapshot(query(spots, where('hostUid', '==', uid)), (snap) => {
    mine = snap.docs.map(withId)
    emit()
  })
  return () => {
    a()
    b()
  }
}

export async function createSpot(uid, data) {
  const spot = { ...data, hostUid: uid, status: 'pending', createdAt: Date.now() }
  const ref = await addDoc(collection(db, 'spots'), spot)
  return { ...spot, id: ref.id }
}

export function subscribeRequests(uid, cb) {
  const reqs = collection(db, 'trainRequests')
  const state = { sent: [], hosted: [], gyms: {} }
  const emit = () => {
    const received = new Map([...state.hosted, ...Object.values(state.gyms).flat()].map((r) => [r.id, r]))
    cb({ sent: state.sent, received: [...received.values()] })
  }
  const a = onSnapshot(query(reqs, where('from', '==', uid)), (snap) => {
    state.sent = snap.docs.map(withId)
    emit()
  })
  const b = onSnapshot(query(reqs, where('hostUid', '==', uid)), (snap) => {
    state.hosted = snap.docs.map(withId)
    emit()
  })
  // Gym owners also see requests made before they claimed the listing.
  let stopped = false
  const gymSubs = []
  getDocs(query(collection(db, 'gyms'), where('ownerUid', '==', uid))).then((snap) => {
    if (stopped) return
    for (const g of snap.docs) {
      gymSubs.push(
        onSnapshot(query(reqs, where('placeId', '==', g.id)), (s) => {
          state.gyms[g.id] = s.docs.map(withId)
          emit()
        }),
      )
    }
  })
  return () => {
    stopped = true
    a()
    b()
    gymSubs.forEach((u) => u())
  }
}

export async function requestTraining(uid, data) {
  const req = { ...data, from: uid, status: 'pending', at: Date.now() }
  const ref = await addDoc(collection(db, 'trainRequests'), req)
  if (!data.hostUid && data.placeKind === 'gym') {
    await setDoc(doc(db, 'gymDemand', data.placeId), { requests: increment(1) }, { merge: true }).catch(console.error)
  }
  return { ...req, id: ref.id }
}

export const respondRequest = (id, status) => updateDoc(doc(db, 'trainRequests', id), { status })

// Gym claims are reviewed manually; approval = creating gyms/{directoryId} with ownerUid.
export async function getGymDemand(gymId) {
  const snap = await getDoc(doc(db, 'gymDemand', gymId))
  return snap.exists() ? snap.data().requests ?? 0 : 0
}

export async function getMyClaim(uid, gymId) {
  const snap = await getDocs(query(collection(db, 'gymClaims'), where('uid', '==', uid), where('gymId', '==', gymId), limit(1)))
  return snap.empty ? null : withId(snap.docs[0])
}

export async function claimGym(uid, gym, details) {
  const claim = { ...details, gymId: gym.id, gymName: gym.name, gymCity: gym.city ?? '', uid, status: 'pending', at: Date.now() }
  const ref = await addDoc(collection(db, 'gymClaims'), claim)
  return { ...claim, id: ref.id }
}

// Messages
export const subscribeMessages = (threadId, cb) =>
  onSnapshot(query(collection(db, 'threads', threadId, 'messages'), orderBy('at')), (snap) =>
    cb(snap.docs.map(withId)),
  )

export const sendMessage = (threadId, from, text) =>
  addDoc(collection(db, 'threads', threadId, 'messages'), { from, text, at: Date.now() })
