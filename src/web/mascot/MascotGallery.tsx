import { useRef, useState, type PointerEvent } from 'react'
import { ChispaCanvas, type ChispaEmote } from './ChispaCanvas'
import { LevelBadge, Mascot } from './Mascot'
import {
  MASCOT_FAMILIES,
  MASCOT_POSES,
  poseActivityLabel,
  type MascotFamily,
  type MascotPose,
  type MascotState,
} from './mascotState'

type GalleryCondition = 'normal' | 'error' | 'alert'

const FAMILY_LABELS: Record<MascotFamily, string> = {
  claude: 'Claude',
  codex: 'Codex',
  gemini: 'Gemini',
  antigravity: 'Antigravity',
}

const CONDITION_OPTIONS: readonly { id: GalleryCondition; label: string }[] = [
  { id: 'normal', label: 'Normal' },
  { id: 'error', label: 'Error' },
  { id: 'alert', label: 'Alerta N4' },
]

const EMOTE_OPTIONS: readonly { name: ChispaEmote; label: string }[] = [
  { name: 'greeting', label: 'Saludar' },
  { name: 'squish', label: 'Apretar' },
  { name: 'happyJump', label: 'Saltar' },
  { name: 'dizzy', label: 'Marear' },
]

const POSE_STATE: Record<MascotPose, MascotState> = {
  sleeping: 'sleeping',
  thinking: 'thinking',
  working: 'working',
  cooking: 'tool',
  sherlock: 'tool',
  coffee: 'happy',
  headphones: 'waiting',
  wizard: 'working',
}

function resolveState(pose: MascotPose, condition: GalleryCondition): MascotState {
  if (condition === 'error') return 'error'
  if (condition === 'alert') return 'alert'
  return POSE_STATE[pose]
}

export function MascotGallery() {
  const [family, setFamily] = useState<MascotFamily>('claude')
  const [pose, setPose] = useState<MascotPose>('working')
  const [condition, setCondition] = useState<GalleryCondition>('normal')
  const [emote, setEmote] = useState<{ name: ChispaEmote; id: number } | null>(null)
  const emoteIdRef = useRef(0)
  const cursorRef = useRef<{ x: number; y: number } | null>(null)
  const canvasWrapRef = useRef<HTMLDivElement>(null)

  const level = condition === 'alert' ? 4 : null
  const activeState = resolveState(pose, condition)

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = canvasWrapRef.current?.getBoundingClientRect()
    if (!rect) return
    cursorRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  const handlePointerLeave = () => {
    cursorRef.current = null
  }

  const triggerEmote = (name: ChispaEmote) => {
    setEmote({ name, id: ++emoteIdRef.current })
  }

  return (
    <section className="mascot-gallery" aria-labelledby="gallery-title">
      <div className="gallery-header">
        <strong id="gallery-title">Galería de mascotas</strong>
        <span>{FAMILY_LABELS[family]} · {poseActivityLabel(pose)}</span>
      </div>

      <div className="gallery-controls">
        <div className="gallery-group" role="group" aria-label="Familias de mascota">
          <span className="gallery-label">Familia</span>
          <div className="gallery-chips">
            {MASCOT_FAMILIES.map((f) => (
              <button
                key={f}
                type="button"
                className="gallery-chip"
                aria-pressed={family === f}
                onClick={() => setFamily(f)}
              >
                {FAMILY_LABELS[f]}
              </button>
            ))}
          </div>
        </div>

        <div className="gallery-group" role="group" aria-label="Poses de mascota">
          <span className="gallery-label">Pose</span>
          <div className="gallery-grid">
            {MASCOT_POSES.map((p) => (
              <button
                key={p}
                type="button"
                className="gallery-pose-btn"
                aria-pressed={pose === p}
                onClick={() => setPose(p)}
              >
                <span aria-hidden="true">
                  <Mascot
                    family={family}
                    pose={p}
                    state={resolveState(p, condition)}
                    level={level}
                    size={28}
                  />
                </span>
                <span>{poseActivityLabel(p)}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="gallery-group" role="group" aria-label="Condición de mascota">
          <span className="gallery-label">Condición</span>
          <div className="gallery-chips">
            {CONDITION_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`gallery-chip gallery-chip-${opt.id}`}
                aria-pressed={condition === opt.id}
                onClick={() => setCondition(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div
        className="gallery-stage"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <div className="gallery-stage-card">
          <span className="gallery-stage-title">Flotante SVG</span>
          <div className="gallery-stage-preview">
            <Mascot family={family} pose={pose} state={activeState} level={level} size={64} />
            {level !== null && <LevelBadge level={level} />}
          </div>
          <span className="gallery-stage-meta">{FAMILY_LABELS[family]} · {poseActivityLabel(pose)}</span>
        </div>

        <div className="gallery-stage-card">
          <span className="gallery-stage-title">Isla Canvas 60fps</span>
          <div ref={canvasWrapRef} className="gallery-stage-canvas">
            <ChispaCanvas
              width={48}
              height={48}
              cursorRef={cursorRef}
              emote={emote}
              sleeping={pose === 'sleeping' || activeState === 'sleeping'}
              family={family}
              pose={pose}
              state={activeState}
            />
          </div>
          <span className="gallery-stage-meta">Mueve el puntero encima</span>
        </div>
      </div>

      <div className="gallery-group" role="group" aria-label="Emotes de isla">
        <span className="gallery-label">Emotes en Canvas</span>
        <div className="gallery-emotes">
          {EMOTE_OPTIONS.map((item) => (
            <button
              key={item.name}
              type="button"
              className="gallery-chip"
              onClick={() => triggerEmote(item.name)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
