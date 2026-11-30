import { useEffect, useRef, useState } from 'react'
import { Pause, Play, RotateCcw, Timer } from 'lucide-react'

const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

function beep(ctxRef, freq = 880) {
  try {
    ctxRef.current ??= new (window.AudioContext || window.webkitAudioContext)()
    const ctx = ctxRef.current
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.2, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4)
    osc.connect(gain).connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.4)
  } catch {
    // audio unavailable; the visual timer still works
  }
}

// Interval timer for drilling: work/rest rounds with a bell on each change.
export default function RoundTimer({ rounds, work, rest }) {
  const [state, setState] = useState({ round: 1, phase: 'work', left: work })
  const [running, setRunning] = useState(false)
  const audio = useRef(null)
  const done = state.phase === 'done'

  useEffect(() => {
    setState({ round: 1, phase: 'work', left: work })
    setRunning(false)
  }, [rounds, work, rest])

  useEffect(() => {
    if (!running) return
    const t = setInterval(() => {
      setState((s) => {
        if (s.left > 1) return { ...s, left: s.left - 1 }
        if (s.phase === 'work' && s.round < rounds) return { ...s, phase: 'rest', left: rest }
        if (s.phase === 'rest') return { round: s.round + 1, phase: 'work', left: work }
        return { ...s, phase: 'done', left: 0 }
      })
    }, 1000)
    return () => clearInterval(t)
  }, [running, rounds, work, rest])

  const lastPhase = useRef(null)
  useEffect(() => {
    const key = `${state.round}:${state.phase}`
    if (lastPhase.current === null || !running && !done) {
      lastPhase.current = key
      return
    }
    if (lastPhase.current === key) return
    lastPhase.current = key
    if (state.phase === 'rest') beep(audio, 440)
    else if (state.phase === 'work') beep(audio)
    else {
      beep(audio, 660)
      navigator.vibrate?.(300)
      setRunning(false)
    }
  }, [state.round, state.phase, running, done])

  const total = state.phase === 'rest' ? rest : work
  const pct = done ? 100 : ((total - state.left) / total) * 100
  const color = state.phase === 'rest' ? 'bg-slate-400' : 'bg-blue-500'

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            <Timer className="h-3.5 w-3.5" /> {done ? 'Complete' : `Round ${state.round} of ${rounds} · ${state.phase === 'work' ? 'Drill' : 'Rest'}`}
          </p>
          <p className="display text-5xl tabular-nums text-slate-900" aria-live="polite">{done ? 'Oss!' : fmt(state.left)}</p>
        </div>
        <div className="flex gap-2">
          {!done && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                if (!running && state.round === 1 && state.phase === 'work' && state.left === work) beep(audio)
                setRunning((r) => !r)
              }}
            >
              {running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Start</>}
            </button>
          )}
          <button type="button" className="btn btn-outline" aria-label="Reset timer" onClick={() => { setRunning(false); setState({ round: 1, phase: 'work', left: work }) }}>
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-200">
        <div className={`h-full transition-all duration-1000 ease-linear ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
