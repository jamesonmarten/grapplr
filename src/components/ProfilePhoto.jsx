import { useState } from 'react'

function Photo({ fallback, ...props }) {
  const [failed, setFailed] = useState(false)
  return failed ? fallback : <img {...props} onError={() => setFailed(true)} />
}

export default function ProfilePhoto({ src, fallback, ...props }) {
  return src ? <Photo key={src} src={src} fallback={fallback} {...props} /> : fallback
}
