import { useId } from 'react'
import type { MascotFamily, MascotPose, MascotState } from './mascotState'
import { getVoxelScene, resolveVoxelColor, VOXEL_SIZE, type VoxelAnim, type VoxelLayer, type VoxelRect } from './voxelSprites'
import './mascot-states.css'

export type { MascotFamily, MascotPose, MascotState } from './mascotState'

// Cuadricula 14 x 12 de referencia por familia para compatibilidad y pruebas.
const CLAUDE_GRID = [
  '......ss......',
  '.....ssss.....',
  '......ss......',
  '.......o......',
  '...oooooooo...',
  '..oooooooooo..',
  '..ooeooooeoo..',
  '..ooeooooeoo..',
  '..oloooooolo..',
  '..oooooooooo..',
  '.ooo.oooo.ooo.',
  '.oo..o..o..oo.',
]

export const GRIDS: Record<MascotFamily, string[]> = {
  claude: CLAUDE_GRID,
  codex: [
    '.....ssss.....',
    '....s.ss.s....',
    '.....ssss.....',
    '......oo......',
    '..oooooooooo..',
    '.oooooooooooo.',
    '.oooeooooeooo.',
    '.oooeooooeooo.',
    '.oolooooooolo.',
    '..oooooooooo..',
    '...oo.oo.oo...',
    '...o..oo..o...',
  ],
  gemini: [
    '......ss......',
    '....ssssss....',
    '......ss......',
    '......oo......',
    '....oooooo....',
    '..oooooooooo..',
    '..ooeooooeoo..',
    '..ooeooooeoo..',
    '..oloooooolo..',
    '...oooooooo...',
    '..oo..oo..oo..',
    '.o....oo....o.',
  ],
  antigravity: [
    '......ss......',
    '.....ssss.....',
    '......ss......',
    '...oooooooo...',
    '..oooooooooo..',
    '.ooeeeeeeeeoo.',
    '.ooeeeeeeeeoo.',
    '..oooooooooo..',
    '...oooooooo...',
    '....oooooo....',
    '..ssssssssss..',
    '....ssssss....',
  ],
}

const FAMILY_NAME: Record<MascotFamily, string> = {
  claude: 'Claude',
  codex: 'Codex',
  gemini: 'Gemini',
  antigravity: 'Antigravity',
}

const LABEL: Record<MascotState, string> = {
  sleeping: 'Claude está descansando',
  happy: 'Claude está despierto',
  working: 'Claude está trabajando',
  tool: 'Claude está usando una herramienta',
  thinking: 'Claude está pensando',
  waiting: 'Claude espera una respuesta tuya',
  error: 'Claude tuvo un error',
  alert: 'Un chat casi llena su contexto',
}

const ANIM_CLASS: Record<VoxelAnim, string> = {
  'steam-1': 'm-prop-steam m-prop-steam-1',
  'steam-2': 'm-prop-steam m-prop-steam-2',
  'steam-3': 'm-prop-steam m-prop-steam-3',
  'sizzle-1': 'm-prop-sizzle m-prop-sizzle-1',
  'sizzle-2': 'm-prop-sizzle m-prop-sizzle-2',
  'sizzle-3': 'm-prop-sizzle m-prop-sizzle-3',
  'note-1': 'm-prop-note m-prop-note-1',
  'note-2': 'm-prop-note m-prop-note-2',
  magnifier: 'm-prop-magnifier',
  'paw-l': 'm-prop-paw-l',
  'paw-r': 'm-prop-paw-r',
  'wand-star': 'm-prop-wand-star',
  'wand-spark': 'm-prop-wand-spark',
  'thought-1': 'm-prop-thought m-prop-thought-1',
  'thought-2': 'm-prop-thought m-prop-thought-2',
  'thought-3': 'm-prop-thought m-prop-thought-3',
  halo: 'm-prop-halo',
  'sleep-z': 'm-z m-prop-sleep-z',
  'codex-cursor': 'm-codex-cursor',
  'gemini-orbit-a': 'm-gemini-orbit',
  'gemini-orbit-b': 'm-gemini-orbit m-gemini-orbit-b',
}

const GLINTS_24: readonly [number, number, string][] = [
  [1, 2, 'm-glint m-glint-1'],
  [22, 2, 'm-glint m-glint-2'],
  [1, 13, 'm-glint m-glint-3'],
]

const GEMINI_BADGE_STAR_PATH =
  'M 9 3 C 9.3 6.7 11.3 8.7 15 9 C 11.3 9.3 9.3 11.3 9 15 C 8.7 11.3 6.7 9.3 3 9 C 6.7 8.7 8.7 6.7 9 3 Z'

const BODY_LAYERS = new Set<VoxelLayer>(['propBack', 'body', 'shadow', 'highlight', 'visor', 'eye', 'propFront'])

function derivePose(state: MascotState, announce: boolean): MascotPose {
  if (announce && state !== 'error' && state !== 'alert') return 'wizard'
  switch (state) {
    case 'sleeping':
      return 'sleeping'
    case 'thinking':
      return 'thinking'
    case 'waiting':
      return 'headphones'
    case 'happy':
      return 'coffee'
    case 'tool':
      return 'cooking'
    case 'working':
    case 'alert':
    case 'error':
    default:
      return 'working'
  }
}

function rectClassName(
  rect: VoxelRect,
  family: MascotFamily,
  state: MascotState,
  pose: MascotPose,
): string | undefined {
  const classes: string[] = []
  if (rect.anim) classes.push(ANIM_CLASS[rect.anim])

  if (rect.layer === 'eye' && rect.anim !== 'codex-cursor' && rect.color !== 'spark') {
    classes.push(state === 'error' ? 'm-x' : 'm-eye')
  }

  if (family === 'codex') {
    if (rect.layer === 'visor') classes.push('m-codex-visor')
    if (rect.layer === 'body' && rect.w <= 3 && rect.h === 3) {
      if (rect.x <= 7) classes.push('m-codex-arm-l')
      else if (rect.x >= 15) classes.push('m-codex-arm-r')
    }
    if (rect.layer === 'eye' && rect.color !== 'spark') {
      if (state === 'error') classes.push('m-codex-error')
      else if (pose === 'sleeping') classes.push('m-codex-sleep')
      else if (pose === 'thinking' || state === 'thinking') classes.push('m-codex-thinking')
    }
  }

  return classes.length > 0 ? classes.join(' ') : undefined
}

function renderRect(
  rect: VoxelRect,
  index: number,
  family: MascotFamily,
  state: MascotState,
  pose: MascotPose,
) {
  const isError = state === 'error'
  const fill = resolveVoxelColor(rect.color, family, isError, false)
  const cls = rectClassName(rect, family, state, pose)
  return (
    <rect
      key={`${rect.layer}-${index}-${rect.x}-${rect.y}`}
      className={cls}
      x={rect.x}
      y={rect.y}
      width={rect.w}
      height={rect.h}
      fill={fill}
    />
  )
}

function StatusOverlays({
  state,
  pose,
  lv,
  announce,
  talking,
}: {
  state: MascotState
  pose: MascotPose
  lv: number | null
  announce: boolean
  talking: boolean
}) {
  const mouthY = pose === 'sleeping' ? 15 : 13
  return (
    <>
      {lv !== null && lv >= 4 && (
        <>
          <rect className="m-sweat" x={1.5} y={6} width={1} height={1.5} fill="var(--mascot-sweat)" />
          <rect className="m-sweat m-sweat-b" x={21.5} y={7.5} width={1} height={1.5} fill="var(--mascot-sweat)" />
        </>
      )}
      {announce &&
        GLINTS_24.map(([x, y, cls]) => (
          <rect key={`g-${x}-${y}`} className={cls} x={x} y={y} width={1} height={1} fill="var(--mascot-spark)" />
        ))}
      {state === 'thinking' &&
        [4, 7, 10].map((x, i) => (
          <rect
            key={`d-${x}`}
            className={`m-dot m-dot-${i + 1}`}
            x={x}
            y={1}
            width={1.2}
            height={1.2}
            fill="var(--mascot-dot, var(--mascot-spark))"
          />
        ))}
      {state === 'waiting' && (
        <g className="m-wait">
          <rect x={21} y={1} width={1.5} height={3.5} rx={0.6} fill="var(--mascot-wait)" />
          <rect x={21} y={5.5} width={1.5} height={1.5} rx={0.6} fill="var(--mascot-wait)" />
        </g>
      )}
      {state === 'alert' && (
        <text className="m-alert" x={19.5} y={6.5} fontSize={6} fontWeight="bold" fill="var(--danger)">
          !
        </text>
      )}
      {state === 'sleeping' && pose !== 'sleeping' && (
        <text className="m-z" x={20.5} y={5} fontSize={4.5} fill="var(--muted)">
          z
        </text>
      )}
      {talking && (
        <g className="m-mouth" fill="var(--mascot-eye)">
          <g className="m-mouth-frame m-mouth-1">
            <rect x={11} y={mouthY} width={2} height={1} />
          </g>
          <g className="m-mouth-frame m-mouth-2">
            <rect x={11} y={mouthY - 1} width={2} height={2} />
          </g>
          <g className="m-mouth-frame m-mouth-3">
            <rect x={10} y={mouthY - 1} width={4} height={1} />
            <rect x={11} y={mouthY} width={2} height={1} />
          </g>
        </g>
      )}
    </>
  )
}

export function Mascot({
  state = 'sleeping',
  family = 'claude',
  pose,
  size = 56,
  level,
  announce = false,
  talking = false,
}: {
  state?: MascotState
  family?: MascotFamily
  pose?: MascotPose
  size?: number
  level?: number | null
  announce?: boolean
  talking?: boolean
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const lv = level && level >= 1 && level <= 5 ? level : null
  const busy = state === 'working' || state === 'tool' || state === 'thinking'
  const effectivePose = pose ?? derivePose(state, announce)
  const baseLabel = family === 'claude' ? LABEL[state] : LABEL[state].replace('Claude', FAMILY_NAME[family])
  const ariaLabel = lv ? `${baseLabel}, nivel ${lv}` : baseLabel
  const className = `mascot mascot-family-${family} mascot-${state}${busy ? ' mascot-working' : ''}${lv ? ` mascot-lv${lv}` : ''}${announce ? ' mascot-announce' : ''}${talking ? ' mascot-talking' : ''} mascot-pose-${effectivePose}`

  const scene = getVoxelScene(family, effectivePose, state)
  const bodyRects = scene.filter((rect) => BODY_LAYERS.has(rect.layer))
  const fxRects = scene.filter((rect) => !BODY_LAYERS.has(rect.layer))

  const hasAuraDefs = family === 'gemini' || family === 'antigravity'
  const clipId = `${uid}-${family}-clip`
  const glowId = `${uid}-${family}-glow`
  const isError = state === 'error'

  const renderBodyContent = () => {
    if (family === 'codex') {
      const headRects = bodyRects.filter((rect) => rect.layer === 'visor' || (rect.layer === 'eye' && rect.color !== 'spark') || (rect.layer !== 'propFront' && rect.y < 12))
      const restRects = bodyRects.filter((rect) => !(rect.layer === 'visor' || (rect.layer === 'eye' && rect.color !== 'spark') || (rect.layer !== 'propFront' && rect.y < 12)))
      return (
        <>
          {restRects.map((rect, idx) => renderRect(rect, idx, family, state, effectivePose))}
          <g className="m-codex-head">
            {headRects.map((rect, idx) => renderRect(rect, idx + restRects.length, family, state, effectivePose))}
          </g>
        </>
      )
    }

    if (family === 'gemini') {
      return (
        <g clipPath={`url(#${clipId})`}>
          <rect x={0} y={0} width={VOXEL_SIZE} height={VOXEL_SIZE} fill={`url(#${glowId})`} />
          {bodyRects.map((rect, idx) => renderRect(rect, idx, family, state, effectivePose))}
          {isError && <rect className="m-gemini-error-flare" x={11} y={11} width={2} height={2} fill="#FFE4E6" fillOpacity={0.85} />}
        </g>
      )
    }

    if (family === 'antigravity') {
      return (
        <g clipPath={`url(#${clipId})`}>
          <rect x={0} y={0} width={VOXEL_SIZE} height={VOXEL_SIZE} fill={`url(#${glowId})`} />
          {bodyRects.map((rect, idx) => renderRect(rect, idx, family, state, effectivePose))}
        </g>
      )
    }

    return bodyRects.map((rect, idx) => renderRect(rect, idx, family, state, effectivePose))
  }

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox={`0 0 ${VOXEL_SIZE} ${VOXEL_SIZE}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={ariaLabel}
    >
      {hasAuraDefs && (
        <defs>
          <clipPath id={clipId}>
            <rect x={0} y={0} width={VOXEL_SIZE} height={VOXEL_SIZE} />
          </clipPath>
          <radialGradient id={glowId} cx="0.5" cy="0.48" r="0.48">
            <stop
              offset="0%"
              stopColor={isError ? '#FF8A80' : family === 'antigravity' ? '#38BDF8' : '#93C5FD'}
              stopOpacity={0.22}
            />
            <stop offset="100%" stopColor={family === 'antigravity' ? '#7C5CFF' : '#3B82F6'} stopOpacity={0} />
          </radialGradient>
        </defs>
      )}
      {lv !== null && lv >= 4 && (
        <rect
          className="m-ring"
          x={0.4}
          y={0.4}
          width={VOXEL_SIZE - 0.8}
          height={VOXEL_SIZE - 0.8}
          rx={3.5}
          fill="none"
          stroke="var(--lv)"
          strokeWidth={0.6}
        />
      )}
      <g className={family === 'gemini' ? 'm-body m-gemini-star' : 'm-body'}>{renderBodyContent()}</g>
      {fxRects.map((rect, idx) => renderRect(rect, idx, family, state, effectivePose))}
      <StatusOverlays state={state} pose={effectivePose} lv={lv} announce={announce} talking={talking} />
    </svg>
  )
}

// Insignia "N1" a "N5". El color sale de la clase del nivel (--lv en mascot-states.css).
export function LevelBadge({ level }: { level: number }) {
  return (
    <span className={`level-badge mascot-lv${level}`} aria-hidden="true">
      {`N${level}`}
    </span>
  )
}

export function CodexBadge() {
  return (
    <span className="provider-badge codex-badge" title="Codex trabajando" role="img" aria-label="Codex trabajando">
      <svg width={18} height={18} viewBox="0 0 18 18" aria-hidden="true">
        <rect x={1} y={1} width={16} height={16} rx={4.5} fill="#111A3D" stroke="#4669E8" strokeWidth={1.3} />
        <path
          d="M 4.6 6.2 L 8.2 9.0 L 4.6 11.8"
          fill="none"
          stroke="#5CE1E6"
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line x1={9.4} y1={11.8} x2={13.4} y2={11.8} stroke="#5CE1E6" strokeWidth={1.6} strokeLinecap="round" />
      </svg>
    </span>
  )
}

export function GeminiBadge() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const clipId = `${uid}-gb-clip`
  const topGradId = `${uid}-gb-top`
  const leftGradId = `${uid}-gb-left`
  const botGradId = `${uid}-gb-bot`

  return (
    <span className="provider-badge gemini-badge" title="Gemini trabajando" role="img" aria-label="Gemini trabajando">
      <svg width={18} height={18} viewBox="0 0 18 18" aria-hidden="true">
        <defs>
          <clipPath id={clipId}>
            <path d={GEMINI_BADGE_STAR_PATH} />
          </clipPath>
          <radialGradient id={topGradId} cx="0.45" cy="0.08" r="0.58">
            <stop offset="0%" stopColor="#FA4248" stopOpacity={1} />
            <stop offset="100%" stopColor="#FA4248" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={leftGradId} cx="0.06" cy="0.5" r="0.58">
            <stop offset="0%" stopColor="#FBBC04" stopOpacity={1} />
            <stop offset="100%" stopColor="#FBBC04" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={botGradId} cx="0.45" cy="0.92" r="0.56">
            <stop offset="0%" stopColor="#34A853" stopOpacity={1} />
            <stop offset="100%" stopColor="#34A853" stopOpacity={0} />
          </radialGradient>
        </defs>
        <rect x={1} y={1} width={16} height={16} rx={4.5} fill="#0F172A" stroke="#475569" strokeWidth={1.2} />
        <g clipPath={`url(#${clipId})`}>
          <rect x={3} y={3} width={12} height={12} fill="#3B82F6" />
          <rect x={3} y={3} width={12} height={12} fill={`url(#${topGradId})`} />
          <rect x={3} y={3} width={12} height={12} fill={`url(#${leftGradId})`} />
          <rect x={3} y={3} width={12} height={12} fill={`url(#${botGradId})`} />
        </g>
      </svg>
    </span>
  )
}

export function AntigravityBadge() {
  return (
    <span
      className="provider-badge antigravity-badge"
      title="Antigravity trabajando"
      role="img"
      aria-label="Antigravity trabajando"
    >
      <svg width={18} height={18} viewBox="0 0 18 18" aria-hidden="true">
        <rect x={1} y={1} width={16} height={16} rx={4.5} fill="#14102E" stroke="#7C5CFF" strokeWidth={1.3} />
        <ellipse cx={9} cy={12.5} rx={4.5} ry={1.4} fill="none" stroke="#38BDF8" strokeWidth={1.3} />
        <path d={GEMINI_BADGE_STAR_PATH} transform="translate(3 1.5) scale(0.66)" fill="#38BDF8" />
      </svg>
    </span>
  )
}
