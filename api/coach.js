// POST /api/coach { question, summary, profile } → { reply }
// Uses an OpenAI-compatible chat API when OPENAI_API_KEY is set; otherwise 501 so the app falls back to its built-in coach.

const SYSTEM = `You are the Grapplr MMA Connect Coach, a concise, encouraging Brazilian Jiu-Jitsu and MMA training coach.
Use the athlete's logged stats to give specific, practical advice (drills, positional sparring, recovery).
Never give medical diagnoses; suggest seeing a professional for injuries. Keep answers under 160 words.`

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Headers', 'content-type')
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })
  const key = process.env.OPENAI_API_KEY
  if (!key) return res.status(501).json({ error: 'AI coach not configured' })

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body ?? {}
  const question = String(body.question ?? '').slice(0, 800)
  if (!question.trim()) return res.status(400).json({ error: 'Missing question' })
  const context = JSON.stringify({ profile: body.profile ?? {}, stats: body.summary ?? {} }).slice(0, 6000)

  const r = await fetch(`${process.env.OPENAI_BASE_URL ?? 'https://api.openai.com/v1'}/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL ?? 'gpt-4o-mini',
      max_tokens: 350,
      temperature: 0.6,
      messages: [
        { role: 'system', content: SYSTEM },
        { role: 'system', content: `Athlete data: ${context}` },
        { role: 'user', content: question },
      ],
    }),
    signal: AbortSignal.timeout(25000),
  }).catch(() => null)
  if (!r?.ok) return res.status(502).json({ error: 'Coach is unavailable right now' })
  const json = await r.json()
  res.status(200).json({ reply: json.choices?.[0]?.message?.content?.trim() ?? '' })
}
