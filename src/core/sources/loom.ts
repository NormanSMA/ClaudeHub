import type { Rec } from '../types'

const ID_PREFIX = 'loom:'
const MAX_LINE_BYTES = 16_384

const nonNeg = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0)
const nonEmptyStr = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null)
const asObj = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null

function parseTs(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v) && v > 0) return v
  if (typeof v === 'string' && v) {
    const parsed = Date.parse(v)
    if (!Number.isNaN(parsed) && parsed > 0) return parsed
  }
  return null
}

/** Ids de Loom ya registrados en este archivo para evitar duplicados al reanudar lectura. */
export const seenLoomIds = (recs: readonly Rec[]): Set<string> => new Set(recs.map((r) => r.id))

/**
 * Parsea lineas JSONL emitidas por Loom hacia `~/.claudehub/loom-runs.jsonl`.
 * Solo extrae metricas numericas y metadatos de sesion/rol; descarta registros sin tokens o lineas gigantes.
 */
export function parseLoomChunk(text: string, seen: Set<string>): Rec[] {
  const recs: Rec[] = []
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim()
    if (!line || Buffer.byteLength(line, 'utf8') > MAX_LINE_BYTES) continue
    let parsed: unknown
    try {
      parsed = JSON.parse(line)
    } catch {
      continue
    }
    const o = asObj(parsed)
    if (!o) continue
    const rawId = nonEmptyStr(o.id)
    if (!rawId) continue
    const id = rawId.startsWith(ID_PREFIX) ? rawId : ID_PREFIX + rawId
    if (seen.has(id)) continue

    const ts = parseTs(o.ts)
    if (ts === null) continue

    const role: Rec['role'] = o.role === 'subagent' ? 'subagent' : 'orchestrator'
    const provider = nonEmptyStr(o.providerId) ?? nonEmptyStr(o.provider_id) ?? nonEmptyStr(o.provider)
    const orchModel = nonEmptyStr(o.orchestratorModel) ?? nonEmptyStr(o.orchestrator_model)
    const rawModel = nonEmptyStr(o.model)
    const model = rawModel && !(role === 'orchestrator' && orchModel && rawModel === provider)
      ? rawModel
      : (orchModel ?? rawModel)
    if (!model) continue

    const tokens = asObj(o.tokens)
    const cache = asObj(tokens?.cache)
    const input = nonNeg(o.input ?? tokens?.input)
    const rawOutput = nonNeg(o.output ?? tokens?.output)
    const reasoning = nonNeg(o.reasoning ?? tokens?.reasoning)
    const output = rawOutput > 0 ? rawOutput : reasoning
    const cacheRead = nonNeg(o.cacheRead ?? o.cache_read ?? tokens?.cacheRead ?? tokens?.cache_read ?? cache?.read)
    const cacheWrite = nonNeg(o.cacheWrite ?? o.cache_write ?? tokens?.cacheWrite ?? tokens?.cache_write ?? cache?.write)
    if (input + output + cacheRead + cacheWrite <= 0) continue

    const session = nonEmptyStr(o.session) ?? id
    const project = nonEmptyStr(o.project) ?? 'loom'
    const agent = role === 'subagent' ? (nonEmptyStr(o.agent) ?? provider ?? 'loom') : undefined
    const command = nonEmptyStr(o.command)
    const rawLatency = o.latencyMs ?? o.latency_ms ?? o.latency
    const latencyMs = typeof rawLatency === 'number' && Number.isFinite(rawLatency) && rawLatency >= 0 ? rawLatency : undefined

    seen.add(id)
    recs.push({
      id,
      ts,
      model,
      input,
      cacheRead,
      cacheWrite,
      output,
      ...(reasoning > 0 ? { reasoning } : {}),
      session,
      project,
      role,
      ...(agent ? { agent, agentFile: session } : {}),
      ...(command ? { command } : {}),
      ...(latencyMs !== undefined ? { latencyMs } : {}),
      source: 'loom',
    })
  }
  return recs
}
