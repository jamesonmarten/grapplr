export const isFirebase = Boolean(import.meta.env.VITE_FIREBASE_API_KEY)

const api = isFirebase ? await import('./firebase.js') : await import('./demo.js')

export default api

export const threadIdFor = (a, b) => [a, b].sort().join('_')
