import { Star } from 'lucide-react'

export const average = (ratings) =>
  ratings.length ? ratings.reduce((sum, r) => sum + r.stars, 0) / ratings.length : null

export default function Stars({ value = 0, onChange, size = 'h-4 w-4' }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => {
        const icon = (
          <Star className={`${size} ${n <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'fill-slate-200 text-slate-200'}`} />
        )
        return onChange ? (
          <button key={n} type="button" onClick={() => onChange(n)} className="p-0.5 transition hover:scale-110" aria-label={`${n} star${n > 1 ? 's' : ''}`}>
            {icon}
          </button>
        ) : (
          <span key={n}>{icon}</span>
        )
      })}
    </span>
  )
}
