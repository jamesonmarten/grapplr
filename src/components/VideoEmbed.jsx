import { useState } from 'react'
import { ExternalLink, Play } from 'lucide-react'
import { ytThumb, ytWatch } from '../lib/techniques.js'

// Click-to-load YouTube player: no third-party requests until the viewer presses play.
export default function VideoEmbed({ video, title }) {
  const [playing, setPlaying] = useState(false)
  const frame = video.short ? 'mx-auto aspect-[9/16] max-h-[78dvh]' : 'aspect-video w-full'

  return (
    <figure>
      <div className={`relative overflow-hidden rounded-2xl border border-slate-200 bg-black ${frame}`}>
        {playing ? (
          <iframe
            className="absolute inset-0 h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
            title={`${title} — ${video.coach}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <button type="button" onClick={() => setPlaying(true)} className="group absolute inset-0" aria-label={`Play: ${title} with ${video.coach}`}>
            <img src={ytThumb(video.id)} alt="" loading="lazy" className="h-full w-full object-cover opacity-80 transition group-hover:opacity-100" />
            <span className="absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-black/20" />
            <span className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-blue-600 text-white shadow-xl shadow-blue-600/40 transition group-hover:scale-110">
              <Play className="ml-1 h-7 w-7 fill-current" />
            </span>
            {video.short && <span className="absolute left-3 top-3 rounded bg-blue-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-white">Reel</span>}
          </button>
        )}
      </div>
      <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>
          Instruction by <strong className="text-slate-700">{video.coach}</strong>
          {video.channel !== video.coach && <> · {video.channel}</>}
        </span>
        <a href={ytWatch(video)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-blue-500 hover:text-blue-400">
          Watch on YouTube <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </figcaption>
    </figure>
  )
}
