export type MascotState = 'sleeping' | 'working' | 'happy' | 'alert' | 'tool' | 'thinking' | 'waiting' | 'error'
export type MascotFamily = 'claude' | 'codex' | 'gemini' | 'antigravity'
export const MASCOT_FAMILIES: readonly MascotFamily[] = ['claude', 'codex', 'gemini', 'antigravity']

export type MascotPose = 'sleeping' | 'thinking' | 'working' | 'cooking' | 'sherlock' | 'coffee' | 'headphones' | 'wizard'
export const MASCOT_POSES: readonly MascotPose[] = [
  'sleeping',
  'thinking',
  'working',
  'cooking',
  'sherlock',
  'coffee',
  'headphones',
  'wizard',
]

// Forma minima de /api/active que necesita la mascota. Los campos nuevos son opcionales: un servidor viejo no los envia.
export interface MascotInput {
  alertAt?: number
  chats?: { working: boolean; context: { pct: number }; source?: string; model?: string }[]
  plan?: { blocked?: unknown; fiveHour?: { pct: number } | null } | null
  mascot?: MascotState | null
  agents?: { source: string; state: string; tool?: string | null; session?: string }[] | null
  level?: LevelInput | null
}

// Parte de TokenLevel (api.ts) que usa la interfaz de la mascota.
export interface LevelInput {
  level: number
  label?: string
  pct: number
  minutesLeft?: number | null
  exhaustsBeforeReset?: boolean | null
}

const CODEX_BUSY = new Set(['starting', 'thinking', 'tool', 'waiting'])

// Prioridad: waiting y error del hook > alerta de contexto o plan > estado por hooks > regla antigua.
export function pickMascotState(data: MascotInput | null | undefined): MascotState {
  const chats = data?.chats ?? []
  const alertAt = data?.alertAt ?? 0.85
  const worst = Math.max(
    chats.reduce((m, c) => Math.max(m, c.context.pct), 0),
    data?.plan?.blocked ? 1 : (data?.plan?.fiveHour?.pct ?? 0) / 100,
  )
  const hooked = data?.mascot != null && (data.agents?.length ?? 0) > 0
  if (hooked && (data!.mascot === 'waiting' || data!.mascot === 'error')) return data!.mascot!
  if ((chats.length > 0 || hooked) && worst >= alertAt) return 'alert'
  if (hooked) {
    if (data!.mascot === 'sleeping' && chats.length > 0) return chats.some((c) => c.working) ? 'working' : 'happy'
    return data!.mascot!
  }
  if (!chats.length) return 'sleeping'
  return chats.some((c) => c.working) ? 'working' : 'happy'
}

// Nivel valido (entero de 1 a 5) o null. Un servidor viejo no envia `level`.
export function levelFrom(data: MascotInput | null | undefined): LevelInput | null {
  const l = data?.level
  if (!l || !Number.isInteger(l.level) || l.level < 1 || l.level > 5 || !Number.isFinite(l.pct)) return null
  return l
}

export function levelClass(level: LevelInput | null | undefined): string {
  return level ? `mascot-lv${level.level}` : ''
}

// "N3 · 51%"
export function levelText(level: LevelInput): string {
  return `N${level.level} · ${Math.round(level.pct)}%`
}

// "Se agota en ~12 min" solo si el limite llega antes del reinicio y hay proyeccion.
export function exhaustText(level: LevelInput | null | undefined): string | null {
  const m = level?.minutesLeft
  if (!level?.exhaustsBeforeReset || m == null || !Number.isFinite(m) || m < 0) return null
  return `Se agota en ~${Math.max(1, Math.round(m))} min`
}

export function familyOfModel(model?: string, source?: string): MascotFamily {
  const m = model ?? ''
  if (source === 'antigravity') return 'antigravity'
  if (/^gpt|^o[134]-|codex/i.test(m) || source === 'codex') return 'codex'
  if (/gemini|argon|hydrogen/i.test(m) || source === 'gemini') return 'gemini'
  return 'claude'
}

function sourceBusy(data: MascotInput | null | undefined, family: MascotFamily): boolean {
  return (
    (data?.agents ?? []).some((a) => a.source === family && CODEX_BUSY.has(a.state)) ||
    (data?.chats ?? []).some((c) => c.working && familyOfModel(c.model, c.source) === family)
  )
}

export function codexBusy(data: MascotInput | null | undefined): boolean {
  return sourceBusy(data, 'codex')
}

export function geminiBusy(data: MascotInput | null | undefined): boolean {
  return sourceBusy(data, 'gemini')
}

export function antigravityBusy(data: MascotInput | null | undefined): boolean {
  return sourceBusy(data, 'antigravity')
}

export function pickMascotFamily(data: MascotInput | null | undefined): MascotFamily {
  const chats = data?.chats ?? []
  const working = chats.find((c) => c.working)
  if (working) return familyOfModel(working.model, working.source)
  const activeAgent = (data?.agents ?? []).find((a) => CODEX_BUSY.has(a.state))
  if (activeAgent) {
    if (activeAgent.source === 'codex') return 'codex'
    if (activeAgent.source === 'gemini') return 'gemini'
    if (activeAgent.source === 'antigravity') return 'antigravity'
    return 'claude'
  }
  if (chats.length > 0) return familyOfModel(chats[0].model, chats[0].source)
  return 'claude'
}

export function activeToolOf(data: MascotInput | null | undefined): string | null {
  for (const a of data?.agents ?? []) {
    if (a.state === 'tool' && typeof a.tool === 'string') {
      const trimmed = a.tool.trim()
      if (trimmed.length > 0) return trimmed
    }
  }
  return null
}

const SHERLOCK_PREFIXES = [
  'read',
  'grep',
  'glob',
  'find',
  'search',
  'websearch',
  'web_search',
  'webfetch',
  'web_fetch',
  'notebookread',
  'notebook_read',
  'list_',
  'read_',
  'get_',
  'find_',
  'view_',
]

const WIZARD_PREFIXES = [
  'agent',
  'task',
  'skill',
  'subagent',
  'sub_agent',
  'mcp__',
  'loom',
  'todowrite',
  'todo_write',
  'plan',
  'workflow',
  'swarm',
]

const WORKING_PREFIXES = [
  'edit',
  'write',
  'multiedit',
  'multi_edit',
  'notebookedit',
  'notebook_edit',
  'patch',
  'apply_patch',
  'replace',
  'multi_replace',
  'create',
]

const COOKING_PREFIXES = ['bash', 'shell', 'terminal', 'run', 'exec', 'command', 'test', 'build', 'cargo', 'pnpm', 'npm', 'git']

export function poseForTool(tool?: string | null): MascotPose {
  const t = tool?.trim().toLowerCase() ?? ''
  if (!t) return 'cooking'
  if (WIZARD_PREFIXES.some((p) => t.startsWith(p))) return 'wizard'
  if (t === 'ls' || t.startsWith('ls_') || SHERLOCK_PREFIXES.some((p) => t.startsWith(p))) return 'sherlock'
  if (WORKING_PREFIXES.some((p) => t.startsWith(p))) return 'working'
  if (COOKING_PREFIXES.some((p) => t.startsWith(p))) return 'cooking'
  return 'cooking'
}

export function pickMascotPose(
  data: MascotInput | null | undefined,
  state: MascotState = pickMascotState(data),
  announce = false,
): MascotPose {
  if (state === 'sleeping') return 'sleeping'
  if (state === 'waiting') return 'headphones'
  if (state === 'happy') return 'coffee'
  if (state === 'thinking') return 'thinking'
  if (announce && state !== 'error' && state !== 'alert') return 'wizard'
  if ((state === 'working' || state === 'tool') && (data?.chats ?? []).some((c) => c.working && c.source === 'loom')) {
    return 'wizard'
  }
  const tool = activeToolOf(data)
  if (state === 'tool') return poseForTool(tool)
  if (state === 'working') return tool ? poseForTool(tool) : 'working'
  if (state === 'alert') {
    if (tool) return poseForTool(tool)
    return (data?.chats ?? []).some((c) => c.working) ? 'cooking' : 'coffee'
  }
  return tool ? poseForTool(tool) : 'working'
}

const POSE_LABELS: Record<MascotPose, string> = {
  sleeping: 'Descansando',
  thinking: 'Pensando',
  working: 'Programando',
  cooking: 'Cocinando',
  sherlock: 'Investigando',
  coffee: 'En pausa',
  headphones: 'Esperando',
  wizard: 'Orquestando',
}

const TOOL_POSES = new Set<MascotPose>(['cooking', 'sherlock', 'wizard', 'working'])

export function poseActivityLabel(pose: MascotPose, tool?: string | null): string {
  const base = POSE_LABELS[pose]
  const trimmed = tool?.trim()
  if (trimmed && TOOL_POSES.has(pose)) return `${base} · ${trimmed}`
  return base
}
