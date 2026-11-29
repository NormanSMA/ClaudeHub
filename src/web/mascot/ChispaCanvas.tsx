import { useEffect, useRef, useState, type JSX, type MutableRefObject } from 'react'
import type { MascotFamily, MascotPose, MascotState } from './mascotState'
import { getVoxelScene, resolveVoxelColor, VOXEL_SIZE, type VoxelAnim, type VoxelRect } from './voxelSprites'

export type ChispaEmote = 'greeting' | 'squish' | 'dizzy' | 'happyJump'

export interface ChispaCanvasProps {
  width: number
  height: number
  cursorRef: MutableRefObject<{ x: number; y: number } | null>
  emote: { name: ChispaEmote; id: number } | null
  sleeping?: boolean
  family?: MascotFamily
  pose?: MascotPose
  state?: MascotState
}

const DURATION: Record<ChispaEmote, number> = {
  greeting: 1_000,
  squish: 650,
  dizzy: 1_200,
  happyJump: 800,
}

const MOTION_QUERY = '(prefers-reduced-motion: reduce)'
const VOXEL_PIVOT_X = VOXEL_SIZE / 2
const VOXEL_PIVOT_Y = 20

const GROUP_PIVOT_ANIMS = new Set<VoxelAnim>([
  'magnifier',
  'wand-star',
  'halo',
  'sleep-z',
  'note-1',
  'gemini-orbit-a',
  'gemini-orbit-b',
])

interface Point {
  x: number
  y: number
}

interface AnimTransform {
  dx: number
  dy: number
  scaleX: number
  scaleY: number
  rotation: number
  alpha: number
  pivotX: number
  pivotY: number
}

function readAnimOff(): boolean {
  return typeof document !== 'undefined' && document.documentElement.dataset.anim === 'off'
}

function drawSpiral(
  context: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  angle: number,
): void {
  context.save()
  context.translate(cx, cy)
  context.rotate(angle)
  context.beginPath()
  for (let step = 0; step <= 48; step++) {
    const phase = (step / 48) * Math.PI * 4
    const r = (step / 48) * radius
    const sx = Math.cos(phase) * r
    const sy = Math.sin(phase) * r
    if (step === 0) context.moveTo(sx, sy)
    else context.lineTo(sx, sy)
  }
  context.stroke()
  context.restore()
}

function collectGroupCenters(scene: readonly VoxelRect[]): Partial<Record<VoxelAnim, Point>> {
  const bounds: Partial<Record<VoxelAnim, { minX: number; minY: number; maxX: number; maxY: number }>> = {}
  for (const rect of scene) {
    if (!rect.anim || !GROUP_PIVOT_ANIMS.has(rect.anim)) continue
    const prev = bounds[rect.anim]
    const x2 = rect.x + rect.w
    const y2 = rect.y + rect.h
    if (!prev) {
      bounds[rect.anim] = { minX: rect.x, minY: rect.y, maxX: x2, maxY: y2 }
    } else {
      if (rect.x < prev.minX) prev.minX = rect.x
      if (rect.y < prev.minY) prev.minY = rect.y
      if (x2 > prev.maxX) prev.maxX = x2
      if (y2 > prev.maxY) prev.maxY = y2
    }
  }
  const centers: Partial<Record<VoxelAnim, Point>> = {}
  for (const [key, box] of Object.entries(bounds) as [
    VoxelAnim,
    { minX: number; minY: number; maxX: number; maxY: number },
  ][]) {
    centers[key] = {
      x: (box.minX + box.maxX) / 2,
      y: (box.minY + box.maxY) / 2,
    }
  }
  return centers
}

function computeEyeCenters(scene: readonly VoxelRect[]): {
  midY: number
  left: Point
  right: Point
} {
  let minY = Infinity
  let maxY = -Infinity
  let lMinX = Infinity
  let lMaxX = -Infinity
  let lMinY = Infinity
  let lMaxY = -Infinity
  let rMinX = Infinity
  let rMaxX = -Infinity
  let rMinY = Infinity
  let rMaxY = -Infinity

  for (const rect of scene) {
    if (rect.layer !== 'eye' || rect.color === 'spark') continue
    const x2 = rect.x + rect.w
    const y2 = rect.y + rect.h
    if (rect.y < minY) minY = rect.y
    if (y2 > maxY) maxY = y2
    if (rect.x + rect.w / 2 < VOXEL_PIVOT_X) {
      if (rect.x < lMinX) lMinX = rect.x
      if (x2 > lMaxX) lMaxX = x2
      if (rect.y < lMinY) lMinY = rect.y
      if (y2 > lMaxY) lMaxY = y2
    } else {
      if (rect.x < rMinX) rMinX = rect.x
      if (x2 > rMaxX) rMaxX = x2
      if (rect.y < rMinY) rMinY = rect.y
      if (y2 > rMaxY) rMaxY = y2
    }
  }

  const midY = Number.isFinite(minY) ? (minY + maxY) / 2 : 11
  const left = Number.isFinite(lMinX)
    ? { x: (lMinX + lMaxX) / 2, y: (lMinY + lMaxY) / 2 }
    : { x: 9, y: midY }
  const right = Number.isFinite(rMinX)
    ? { x: (rMinX + rMaxX) / 2, y: (rMinY + rMaxY) / 2 }
    : { x: 15, y: midY }

  return { midY, left, right }
}

function computeAnimTransform(
  anim: VoxelAnim,
  now: number,
  state: MascotState,
  rect: VoxelRect,
  groupCenters: Partial<Record<VoxelAnim, Point>>,
): AnimTransform {
  const pivot = groupCenters[anim] ?? {
    x: rect.x + rect.w / 2,
    y: rect.y + rect.h / 2,
  }
  let dx = 0
  let dy = 0
  let scaleX = 1
  let scaleY = 1
  let rotation = 0
  let alpha = 1

  switch (anim) {
    case 'steam-1':
    case 'steam-2':
    case 'steam-3': {
      const offset = anim === 'steam-1' ? 0 : anim === 'steam-2' ? 0.55 / 1.8 : 1.1 / 1.8
      const p = (now / 1_800 + offset) % 1
      const eased = 1 - (1 - p) * (1 - p)
      dy = 0.5 - 1.9 * eased
      alpha = p < 0.45 ? 0.2 + (0.75 * p) / 0.45 : 0.95 - (0.85 * (p - 0.45)) / 0.55
      break
    }
    case 'sizzle-1':
    case 'sizzle-2':
    case 'sizzle-3': {
      const offset = anim === 'sizzle-1' ? 0 : anim === 'sizzle-2' ? 0.2 / 0.65 : 0.4 / 0.65
      const p = (now / 650 + offset) % 1
      const hop = Math.sin(p * Math.PI)
      dy = -1.1 * hop
      const scale = 0.9 + 0.25 * hop
      scaleX = scale
      scaleY = scale
      alpha = p < 0.55 ? 1 : 0.45
      break
    }
    case 'note-1':
    case 'note-2': {
      const offset = anim === 'note-1' ? 0 : (0.45 / 1.4) * Math.PI * 2
      const theta = (now / 1_400) * Math.PI * 2 + offset
      const wave = 0.5 + 0.5 * Math.sin(theta)
      dy = -1.0 * wave
      dx = Math.cos(theta * 0.5) * 0.2
      alpha = 0.72 + 0.28 * wave
      break
    }
    case 'magnifier': {
      const theta = (now / 2_200) * Math.PI * 2
      const swing = 0.5 - 0.5 * Math.cos(theta)
      dx = -0.4 * swing
      dy = -0.4 * swing
      rotation = -0.09 * swing
      break
    }
    case 'paw-l': {
      const step = Math.floor(now / 170) % 2
      dy = step === 0 ? -0.8 : 0
      break
    }
    case 'paw-r': {
      const step = Math.floor(now / 170) % 2
      dy = step === 1 ? -0.8 : 0
      break
    }
    case 'wand-star': {
      const theta = (now / 1_200) * Math.PI * 2
      const pulse = 0.5 - 0.5 * Math.cos(theta)
      const scale = 0.92 + 0.23 * pulse
      scaleX = scale
      scaleY = scale
      rotation = Math.sin(theta) * 0.16
      alpha = 0.85 + 0.15 * pulse
      break
    }
    case 'wand-spark': {
      const theta = (now / 900) * Math.PI * 2 + rect.x * 0.7 + rect.y * 1.1
      const pulse = 0.5 + 0.5 * Math.sin(theta)
      const scale = 0.75 + 0.35 * pulse
      scaleX = scale
      scaleY = scale
      alpha = 0.35 + 0.65 * pulse
      break
    }
    case 'thought-1':
    case 'thought-2':
    case 'thought-3': {
      const activePhase = Math.floor(now / 450) % 3
      const idx = anim === 'thought-1' ? 0 : anim === 'thought-2' ? 1 : 2
      const isOn = activePhase === idx
      alpha = isOn ? 1 : 0.35
      const scale = isOn ? 1.12 : 0.9
      scaleX = scale
      scaleY = scale
      break
    }
    case 'halo': {
      const theta = (now / 1_800) * Math.PI * 2
      const pulse = 0.5 - 0.5 * Math.cos(theta)
      dy = -0.3 * pulse
      scaleX = 0.94 + 0.12 * pulse
      alpha = 0.7 + 0.3 * pulse
      break
    }
    case 'sleep-z': {
      const p = (now / 2_400) % 1
      dx = 0.9 * p
      dy = -1.4 * p
      alpha = p < 0.25 ? 0.25 + (0.75 * p) / 0.25 : Math.max(0.15, 1 - 0.85 * ((p - 0.25) / 0.75))
      break
    }
    case 'codex-cursor': {
      alpha = now % 1_000 < 550 ? 1 : 0.12
      break
    }
    case 'gemini-orbit-a':
    case 'gemini-orbit-b': {
      const period = state === 'working' || state === 'tool' ? 1_300 : 2_400
      const offset = anim === 'gemini-orbit-b' ? Math.PI : 0
      const theta = (now / period) * Math.PI * 2 + offset
      const pulse = 0.5 + 0.5 * Math.sin(theta)
      const scale = 0.85 + 0.3 * pulse
      scaleX = scale
      scaleY = scale
      alpha = 0.45 + 0.55 * pulse
      rotation = 0.21 * pulse
      dx = Math.cos(theta) * 0.35
      dy = Math.sin(theta) * 0.35
      break
    }
  }

  return {
    dx,
    dy,
    scaleX,
    scaleY,
    rotation,
    alpha,
    pivotX: pivot.x,
    pivotY: pivot.y,
  }
}

export function ChispaCanvas({
  width,
  height,
  cursorRef,
  emote,
  sleeping = false,
  family = 'claude',
  pose,
  state,
}: ChispaCanvasProps): JSX.Element {
  const resolvedState: MascotState = state ?? (sleeping ? 'sleeping' : 'working')
  const resolvedPose: MascotPose =
    pose ??
    (sleeping || resolvedState === 'sleeping'
      ? 'sleeping'
      : resolvedState === 'happy'
        ? 'coffee'
        : resolvedState === 'thinking'
          ? 'thinking'
          : resolvedState === 'waiting'
            ? 'headphones'
            : resolvedState === 'tool'
              ? 'cooking'
              : 'working')

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const inputsRef = useRef({ cursorRef, emote, family, resolvedPose, resolvedState })
  const emoteRef = useRef<{ name: ChispaEmote; start: number } | null>(null)
  const emoteIdRef = useRef<number | null>(null)
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(MOTION_QUERY).matches,
  )
  const [animOff, setAnimOff] = useState(readAnimOff)
  inputsRef.current = { cursorRef, emote, family, resolvedPose, resolvedState }

  useEffect(() => {
    const media = window.matchMedia(MOTION_QUERY)
    const update = () => setReduced(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return
    const target = document.documentElement
    const sync = () => setAnimOff(target.dataset.anim === 'off')
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(target, { attributes: true, attributeFilter: ['data-anim'] })
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return
    const context = canvas.getContext('2d')
    if (!context) return

    const unit = Math.min(width / 26, height / 26)
    let pixelRatio = 0
    let frameId = 0
    let lastPaint = performance.now()
    let nextBlink = lastPaint + 2_000 + Math.random() * 3_000
    let blinkStart: number | null = null

    const draw = (now: number) => {
      const ratio = window.devicePixelRatio || 1
      if (pixelRatio !== ratio) {
        pixelRatio = ratio
        canvas.width = Math.max(1, Math.round(width * ratio))
        canvas.height = Math.max(1, Math.round(height * ratio))
      }
      context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
      context.imageSmoothingEnabled = false
      context.clearRect(0, 0, width, height)

      const inputs = inputsRef.current
      const staticMode = reduced || animOff || readAnimOff()
      const nextEmote = inputs.emote
      if ((nextEmote?.id ?? null) !== emoteIdRef.current) {
        emoteIdRef.current = nextEmote?.id ?? null
        if (nextEmote) emoteRef.current = { name: nextEmote.name, start: now }
      }
      if (staticMode) emoteRef.current = null
      const active = emoteRef.current
      let progress = 0
      if (active) {
        progress = Math.min(1, (now - active.start) / DURATION[active.name])
        if (progress >= 1) emoteRef.current = null
      }

      const activePose = inputs.resolvedPose
      const activeState = inputs.resolvedState
      const activeFamily = inputs.family
      const isSleeping = activePose === 'sleeping'
      const isError = activeState === 'error'
      const awake = !isSleeping && !isError

      const breath = staticMode ? 0 : Math.sin(now / (isSleeping ? 850 : 550)) * 0.025
      let scaleX = 1 - breath * 0.5
      let scaleY = 1 + breath
      let lift = 0
      let rotation = 0

      if (!staticMode && activePose === 'headphones') {
        rotation += Math.sin(now / 175) * 0.025
        lift += (0.5 - 0.5 * Math.cos(now / 87.5)) * 0.25
      }

      const name = emoteRef.current?.name
      if (name === 'greeting') {
        lift += Math.abs(Math.sin(progress * Math.PI * 3)) * (1 - progress) * 1.2
        rotation += Math.sin(progress * Math.PI * 6) * 0.05
      } else if (name === 'squish') {
        const squash = Math.sin(progress * Math.PI)
        scaleX *= 1 + squash * 0.22
        scaleY *= 1 - squash * 0.35
      } else if (name === 'dizzy') {
        rotation += Math.sin(progress * Math.PI * 6) * 0.12 * Math.sin(progress * Math.PI)
      } else if (name === 'happyJump') {
        lift += 3 * 4 * progress * (1 - progress)
      }

      if (!staticMode && awake && name !== 'dizzy' && now >= nextBlink && blinkStart === null) {
        blinkStart = now
      }
      let closed = 0
      if (!staticMode && blinkStart !== null) {
        const elapsed = now - blinkStart
        closed = Math.sin(Math.min(1, elapsed / 160) * Math.PI)
        if (elapsed >= 160) {
          blinkStart = null
          nextBlink = now + 2_000 + Math.random() * 3_000
        }
      }

      let pupilX = 0
      let pupilY = 0
      const cursor = inputs.cursorRef.current
      if (cursor && !staticMode && awake && name !== 'dizzy') {
        const dx = (cursor.x - width / 2) / unit
        const dy = (cursor.y - height / 2) / unit
        const distance = Math.hypot(dx, dy)
        if (Number.isFinite(distance) && distance > 0) {
          const factor = Math.min(0.08, 0.45 / distance)
          pupilX = dx * factor
          pupilY = dy * factor
        }
      }

      const scene = getVoxelScene(activeFamily, activePose, activeState)
      const groupCenters = staticMode ? {} : collectGroupCenters(scene)
      const eyeCenters = computeEyeCenters(scene)
      const isDizzy = !staticMode && name === 'dizzy'
      let dizzyDrawn = false

      context.save()
      context.translate(width / 2, height / 2 + (VOXEL_PIVOT_Y - VOXEL_SIZE / 2) * unit - lift * unit)
      context.scale(unit * scaleX, unit * scaleY)
      context.rotate(rotation)
      context.translate(-VOXEL_PIVOT_X, -VOXEL_PIVOT_Y)

      for (const rect of scene) {
        const isEyeRect = rect.layer === 'eye' && rect.color !== 'spark'
        if (isDizzy && isEyeRect) {
          if (!dizzyDrawn) {
            dizzyDrawn = true
            context.strokeStyle = resolveVoxelColor('eye', activeFamily, isError, true)
            context.lineWidth = 0.42
            context.lineCap = 'round'
            const angle = progress * Math.PI * 8
            drawSpiral(context, eyeCenters.left.x, eyeCenters.left.y, 1.35, angle)
            drawSpiral(context, eyeCenters.right.x, eyeCenters.right.y, 1.35, angle)
          }
          continue
        }

        const fill = resolveVoxelColor(rect.color, activeFamily, isError, true)
        let rx = rect.x
        let ry = rect.y
        const rw = rect.w
        let rh = rect.h

        if (isEyeRect && awake) {
          rx += pupilX
          ry += pupilY
          if (closed > 0 && rect.anim !== 'codex-cursor') {
            const center = ry + rh / 2
            ry += (eyeCenters.midY + pupilY - center) * closed * 0.85
            rh = Math.max(0.25, rh * (1 - closed * 0.78))
          }
        }

        if (!staticMode && rect.anim) {
          const tx = computeAnimTransform(rect.anim, now, activeState, rect, groupCenters)
          const extraAlpha = rect.anim === 'codex-cursor' && closed > 0.7 ? 0.15 : 1
          context.save()
          context.globalAlpha *= tx.alpha * extraAlpha
          context.translate(tx.pivotX + tx.dx, tx.pivotY + tx.dy)
          if (tx.rotation !== 0) context.rotate(tx.rotation)
          if (tx.scaleX !== 1 || tx.scaleY !== 1) context.scale(tx.scaleX, tx.scaleY)
          context.translate(-tx.pivotX, -tx.pivotY)
          context.fillStyle = fill
          context.fillRect(rx, ry, rw, rh)
          context.restore()
        } else {
          context.fillStyle = fill
          context.fillRect(rx, ry, rw, rh)
        }
      }

      context.restore()
    }

    draw(lastPaint)
    if (reduced || animOff) return

    // Limita el dibujo a 60 fps en pantallas de mayor frecuencia.
    const interval = 1_000 / 60
    const animate = (now: number) => {
      const elapsed = now - lastPaint
      if (elapsed >= interval - 0.1) {
        lastPaint = now - (Math.max(0, elapsed) % interval)
        draw(now)
      }
      frameId = requestAnimationFrame(animate)
    }
    frameId = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frameId)
  }, [width, height, reduced, animOff, family, resolvedPose, resolvedState])

  return <canvas ref={canvasRef} width={width} height={height} style={{ width, height }} aria-hidden="true" />
}
