import ProfilePhoto from './ProfilePhoto.jsx'

const GRADIENTS = [
  'from-blue-600 to-blue-950',
  'from-sky-500 to-blue-900',
  'from-indigo-500 to-blue-950',
  'from-blue-500 to-indigo-950',
  'from-cyan-500 to-blue-900',
]
const SIZES = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-12 w-12 text-sm',
  lg: 'h-16 w-16 text-xl',
  xl: 'h-28 w-28 text-4xl',
}

export const initials = (name) =>
  (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')

export default function Avatar({ name, photo, size = 'md', className = '' }) {
  const hash = [...(name || '')].reduce((h, c) => h + c.charCodeAt(0), 0)
  return (
    <ProfilePhoto
      src={photo}
      alt={name ?? ''}
      loading="lazy"
      className={`shrink-0 rounded-full object-cover ${SIZES[size]} ${className}`}
      fallback={
        <span
          className={`inline-grid shrink-0 place-items-center rounded-full bg-linear-to-br font-bold text-white ${GRADIENTS[hash % GRADIENTS.length]} ${SIZES[size]} ${className}`}
        >
          {initials(name)}
        </span>
      }
    />
  )
}
