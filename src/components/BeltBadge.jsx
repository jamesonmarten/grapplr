import { beltById } from '../lib/constants.js'

export default function BeltBadge({ belt, stripes = 0 }) {
  const b = beltById(belt)
  return (
    <span
      className="inline-flex h-6 items-stretch overflow-hidden rounded-md border text-xs font-semibold"
      style={{ borderColor: b.border ?? b.color }}
      title={`${b.label} belt, ${stripes} stripe${stripes === 1 ? '' : 's'}`}
    >
      <span className="flex items-center px-2" style={{ background: b.color, color: b.text }}>
        {b.label}
      </span>
      <span className="flex items-center gap-0.5 px-1.5" style={{ background: b.id === 'black' ? '#dc2626' : '#0f172a' }}>
        {Array.from({ length: 4 }, (_, i) => (
          <span key={i} className={`h-3.5 w-0.5 rounded-sm ${i < stripes ? 'bg-white' : 'bg-white/15'}`} />
        ))}
      </span>
    </span>
  )
}
