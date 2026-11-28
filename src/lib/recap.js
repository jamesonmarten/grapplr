import { appUrl } from './links.js'
// Renders a shareable 1080×1350 session recap (Instagram portrait) and opens the share sheet or downloads it.
export async function shareRecap(session, profile) {
  await document.fonts?.load?.('80px "Bebas Neue"').catch(() => {})
  const W = 1080
  const H = 1350
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')

  const bg = g.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#0b1a3f')
  bg.addColorStop(0.55, '#060a12')
  bg.addColorStop(1, '#000')
  g.fillStyle = bg
  g.fillRect(0, 0, W, H)
  g.strokeStyle = 'rgba(37,99,235,0.12)'
  g.lineWidth = 3
  for (let x = -H; x < W; x += 34) {
    g.beginPath()
    g.moveTo(x, H)
    g.lineTo(x + H * 0.7, 0)
    g.stroke()
  }

  const display = (size) => `${size}px "Bebas Neue", Impact, sans-serif`
  g.fillStyle = '#2563eb'
  g.fillRect(80, 90, 70, 70)
  g.fillStyle = '#fff'
  g.font = display(64)
  g.fillText('G', 98, 147)
  g.fillText('GRAPPLR', 170, 147)
  const brandWidth = g.measureText('GRAPPLR ').width
  g.fillStyle = '#60a5fa'
  g.fillText('MMA CONNECT', 170 + brandWidth, 147)

  g.fillStyle = '#60a5fa'
  g.font = '600 34px Inter, sans-serif'
  const date = new Date(`${session.date}T12:00:00`).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })
  g.fillText(`${date.toUpperCase()} · ${session.gi?.toUpperCase() ?? ''}`, 80, 280)
  g.fillStyle = '#fff'
  g.font = display(150)
  g.fillText(session.type.toUpperCase(), 80, 420)
  g.font = display(64)
  g.fillStyle = '#cbd5e1'
  g.fillText(profile.name.toUpperCase(), 80, 500)

  const wins = session.rounds?.filter((r) => r.result === 'win').length ?? 0
  const losses = session.rounds?.filter((r) => r.result === 'loss').length ?? 0
  const stats = [
    [`${session.duration}`, 'MINUTES'],
    [`${session.rounds?.length ?? 0}`, 'ROUNDS'],
    [`${wins}-${losses}`, 'SUBS FOR-AGAINST'],
    [`${session.intensity}/10`, 'INTENSITY'],
  ]
  stats.forEach(([v, l], i) => {
    const x = 80 + (i % 2) * 480
    const y = 640 + Math.floor(i / 2) * 230
    g.fillStyle = 'rgba(255,255,255,0.06)'
    g.fillRect(x, y - 130, 440, 200)
    g.fillStyle = '#3b82f6'
    g.font = display(130)
    g.fillText(v, x + 30, y + 10)
    g.fillStyle = '#94a3b8'
    g.font = '700 26px Inter, sans-serif'
    g.fillText(l, x + 32, y + 50)
  })

  const subs = [...new Set(session.rounds?.filter((r) => r.result === 'win' && r.submission).map((r) => r.submission))]
  g.fillStyle = '#fff'
  g.font = display(56)
  g.fillText(subs.length ? `FINISHES: ${subs.join(' · ').toUpperCase()}` : 'TAP EARLY. TRAIN TOMORROW.', 80, 1170, W - 160)
  g.fillStyle = '#60a5fa'
  g.font = '600 30px Inter, sans-serif'
  g.fillText('Find your training partners on grapplr.org', 80, 1260)

  const blob = await new Promise((r) => c.toBlob(r, 'image/png'))
  const file = new File([blob], `grapplr-${session.date}.png`, { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'My training recap', text: `Logged on Grapplr MMA Connect. Oss. ${appUrl(`/?ref=${profile.uid ?? 'recap'}`)}` })
      return
    } catch {
      // share sheet dismissed; fall back to download
    }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
