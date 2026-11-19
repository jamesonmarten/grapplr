const GRADIENTS = [
  'from-blue-600 to-sky-400',
  'from-sky-500 to-cyan-400',
  'from-indigo-500 to-blue-400',
  'from-blue-700 to-indigo-400',
  'from-cyan-500 to-blue-500',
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

export default function Avatar({ name, size = 'md', className = '' }) {
  const hash = [...(name || '')].reduce((h, c) => h + c.charCodeAt(0), 0)
  return (
    <span
      className={`inline-grid shrink-0 place-items-center rounded-full bg-linear-to-br font-bold text-white ${GRADIENTS[hash % GRADIENTS.length]} ${SIZES[size]} ${className}`}
    >
      {initials(name)}
    </span>
  )
}
