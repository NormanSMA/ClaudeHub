const KNOWN: Record<string, string> = {
  haiku: 'Haiku',
  sonnet: 'Sonnet',
  opus: 'Opus',
  fable: 'Fable',
}

const EFFORT_RE = /-(?:low|medium|high|xhigh)$/i

const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

/** "gpt-6.1-sol" -> "GPT 6.1 Sol", "gemini-3-flash-preview" -> "Gemini 3 Flash" */
function otherModelName(raw: string): string | null {
  const id = raw.replace(EFFORT_RE, '')
  if (id === 'gemini-pro-orchestrator-g1-pro') return 'Gemini 4 Argon'
  if (id === 'gpt-oss-120b') return 'GPT-OSS 120B'
  if (id === 'jev-latest' || id.startsWith('jev-')) {
    const ver = id.slice(4)
    return ver === 'latest' ? 'Jev Latest' : ver ? `Jev ${ver}` : 'Jev'
  }
  const ds = id.match(/^deepseek-([a-z0-9.]+)(?:-([a-z0-9.]+))?(?:-([a-z0-9.]+))?$/)
  if (ds) {
    return ['DeepSeek', cap(ds[1]), ds[2] ? cap(ds[2]) : '', ds[3] ? cap(ds[3]) : ''].filter(Boolean).join(' ')
  }
  const gpt = id.match(/^gpt-(\d+(?:\.\d+)?)(?:-([a-z]+))?(?=-|$)/)
  if (gpt) return gpt[2] ? `GPT ${gpt[1]} ${cap(gpt[2])}` : `GPT ${gpt[1]}`
  const gem = id.match(/^gemini-(\d+(?:\.\d+)?)-([a-z]+)(?:-(image))?(?=-|$)/)
  if (gem) return gem[3] ? `Gemini ${gem[1]} ${cap(gem[2])} ${cap(gem[3])}` : `Gemini ${gem[1]} ${cap(gem[2])}`
  return null
}

/**
 * "claude-opus-5-5" -> "Opus 5.5", "claude-haiku-4-5-20251001" -> "Haiku 4.5".
 * Tambien reconoce modelos gpt y gemini.
 */
export function modelName(id: string): string {
  const other = otherModelName(id.toLowerCase())
  if (other) return other
  id = id.replace(EFFORT_RE, '')
  // (?!\d): la fecha "-20250514" no se confunde con la version ("Opus 4", no "Opus 4.20")
  const m = id.toLowerCase().match(/^claude-(?:(\d+)-(\d+)-)?([a-z]+)(?:-(\d{1,2})(?!\d))?(?:-(\d{1,2})(?!\d))?(?:-\d{8})?/)
  if (!m) return id
  const family = KNOWN[m[3]] ?? m[3][0].toUpperCase() + m[3].slice(1)
  const version = m[1] ? `${m[1]}.${m[2]}` : m[4] ? (m[5] ? `${m[4]}.${m[5]}` : m[4]) : ''
  return version ? `${family} ${version}` : family
}
