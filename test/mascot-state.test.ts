import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AntigravityBadge, CodexBadge, GeminiBadge, GRIDS, Mascot } from '../src/web/mascot/Mascot'
import {
  activeToolOf,
  antigravityBusy,
  codexBusy,
  exhaustText,
  familyOfModel,
  geminiBusy,
  levelClass,
  levelFrom,
  levelText,
  MASCOT_FAMILIES,
  MASCOT_POSES,
  pickMascotFamily,
  pickMascotPose,
  pickMascotState,
  poseActivityLabel,
  poseForTool,
  type MascotInput,
} from '../src/web/mascot/mascotState'

const chat = (pct: number, working = false) => ({ working, context: { pct } })
const claude = { source: 'claude', state: 'tool' }

describe('pickMascotState', () => {
  it('servidor viejo sin mascot conserva la regla antigua', () => {
    expect(pickMascotState(null)).toBe('sleeping')
    expect(pickMascotState({ chats: [] })).toBe('sleeping')
    expect(pickMascotState({ chats: [chat(0.2)] })).toBe('happy')
    expect(pickMascotState({ chats: [chat(0.2, true)] })).toBe('working')
    expect(pickMascotState({ chats: [chat(0.9, true)], alertAt: 0.85 })).toBe('alert')
    expect(pickMascotState({ chats: [chat(0.1)], plan: { fiveHour: { pct: 90 } } })).toBe('alert')
    expect(pickMascotState({ chats: [chat(0.1)], plan: { blocked: {} } })).toBe('alert')
  })

  it('agents vacio ignora mascot', () => {
    expect(pickMascotState({ chats: [], mascot: 'tool', agents: [] })).toBe('sleeping')
    expect(pickMascotState({ chats: [chat(0.2)], mascot: 'waiting', agents: [] })).toBe('happy')
  })

  it('waiting y error ganan a la alerta de contexto', () => {
    const base: MascotInput = { chats: [chat(0.99)], alertAt: 0.85, agents: [claude] }
    expect(pickMascotState({ ...base, mascot: 'waiting' })).toBe('waiting')
    expect(pickMascotState({ ...base, mascot: 'error' })).toBe('error')
  })

  it('alerta de contexto gana a tool y thinking', () => {
    const base: MascotInput = { chats: [chat(0.9)], alertAt: 0.85, agents: [claude] }
    expect(pickMascotState({ ...base, mascot: 'tool' })).toBe('alert')
    expect(pickMascotState({ ...base, mascot: 'thinking' })).toBe('alert')
  })

  it('sin alerta usa el estado por hooks', () => {
    const base: MascotInput = { chats: [chat(0.2)], agents: [claude] }
    expect(pickMascotState({ ...base, mascot: 'tool' })).toBe('tool')
    expect(pickMascotState({ ...base, mascot: 'thinking' })).toBe('thinking')
    expect(pickMascotState({ ...base, mascot: 'happy' })).toBe('happy')
    expect(pickMascotState({ chats: [], mascot: 'tool', agents: [{ source: 'codex', state: 'tool' }] })).toBe('tool')
    expect(pickMascotState({ chats: [{ working: true, context: { pct: 0.2 } }], mascot: 'sleeping', agents: [claude] })).toBe('working')
  })
})

describe('nivel de la mascota', () => {
  const lv = { level: 3, label: 'Ritmo Alto', pct: 51.2, minutesLeft: 12.4, exhaustsBeforeReset: true }

  it('levelFrom acepta niveles de 1 a 5 y descarta el resto', () => {
    expect(levelFrom({ level: lv })).toBe(lv)
    for (const bad of [null, undefined, { ...lv, level: 0 }, { ...lv, level: 6 }, { ...lv, level: 2.5 }, { ...lv, pct: NaN }]) {
      expect(levelFrom({ level: bad })).toBeNull()
    }
    expect(levelFrom({})).toBeNull()
    expect(levelFrom(null)).toBeNull()
  })

  it('levelClass da una clase por nivel o nada', () => {
    for (const n of [1, 2, 3, 4, 5]) expect(levelClass({ ...lv, level: n })).toBe(`mascot-lv${n}`)
    expect(levelClass(null)).toBe('')
  })

  it('levelText redondea el porcentaje', () => {
    expect(levelText(lv)).toBe('N3 · 51%')
    expect(levelText({ ...lv, level: 5, pct: 100 })).toBe('N5 · 100%')
  })

  it('exhaustText solo aparece si se agota antes del reinicio', () => {
    expect(exhaustText(lv)).toBe('Se agota en ~12 min')
    expect(exhaustText({ ...lv, minutesLeft: 0.2 })).toBe('Se agota en ~1 min')
    expect(exhaustText({ ...lv, exhaustsBeforeReset: false })).toBeNull()
    expect(exhaustText({ ...lv, exhaustsBeforeReset: null })).toBeNull()
    expect(exhaustText({ ...lv, minutesLeft: null })).toBeNull()
    expect(exhaustText(null)).toBeNull()
  })
})

describe('codexBusy', () => {
  it('detecta Codex activo', () => {
    for (const state of ['starting', 'thinking', 'tool', 'waiting']) {
      expect(codexBusy({ agents: [{ source: 'codex', state }] })).toBe(true)
    }
  })
  it('ignora Codex inactivo, otras fuentes y datos ausentes', () => {
    expect(codexBusy({ agents: [{ source: 'codex', state: 'idle' }] })).toBe(false)
    expect(codexBusy({ agents: [{ source: 'codex', state: 'done' }] })).toBe(false)
    expect(codexBusy({ agents: [{ source: 'claude', state: 'tool' }] })).toBe(false)
    expect(codexBusy({})).toBe(false)
    expect(codexBusy(null)).toBe(false)
  })
  it('detecta chats activos de Codex o modelos GPT trabajando', () => {
    expect(codexBusy({ chats: [{ working: true, context: { pct: 0.2 }, source: 'codex' }] })).toBe(true)
    expect(codexBusy({ chats: [{ working: true, context: { pct: 0.2 }, model: 'GPT-5.4' }] })).toBe(true)
    expect(codexBusy({ chats: [{ working: false, context: { pct: 0.2 }, source: 'codex' }] })).toBe(false)
  })
})

describe('familias de mascota (Claude, Codex, Gemini, Antigravity)', () => {
  it('familyOfModel clasifica modelos y fuentes correctamente', () => {
    expect(familyOfModel('Sonnet 4.6')).toBe('claude')
    expect(familyOfModel('Opus 4.7', 'claude')).toBe('claude')
    expect(familyOfModel('Claude Sonnet 4.6', 'antigravity')).toBe('antigravity')
    expect(familyOfModel('Fable 5.2', 'antigravity')).toBe('antigravity')
    expect(familyOfModel('Mythos 5.1', 'antigravity')).toBe('antigravity')
    expect(familyOfModel('gpt-5.4')).toBe('codex')
    expect(familyOfModel('o3-mini')).toBe('codex')
    expect(familyOfModel('codex-mini')).toBe('codex')
    expect(familyOfModel('Sonnet', 'codex')).toBe('codex')
    expect(familyOfModel('Gemini 2.5 Pro')).toBe('gemini')
    expect(familyOfModel('argon-v1', 'antigravity')).toBe('antigravity')
    expect(familyOfModel(undefined, 'antigravity')).toBe('antigravity')
    expect(familyOfModel(undefined, 'gemini')).toBe('gemini')
    expect(familyOfModel()).toBe('claude')
  })

  it('pickMascotFamily prioriza chat trabajando, luego agente activo y luego primer chat', () => {
    expect(pickMascotFamily(null)).toBe('claude')
    expect(pickMascotFamily({ chats: [] })).toBe('claude')
    expect(pickMascotFamily({
      chats: [
        { working: false, context: { pct: 0.2 }, model: 'Sonnet 4.6', source: 'claude' },
        { working: true, context: { pct: 0.3 }, model: 'Gemini 2.5 Pro', source: 'antigravity' },
      ],
    })).toBe('antigravity')
    expect(pickMascotFamily({
      chats: [{ working: false, context: { pct: 0.2 }, model: 'Sonnet 4.6' }],
      agents: [{ source: 'codex', state: 'tool' }],
    })).toBe('codex')
    expect(pickMascotFamily({
      chats: [{ working: false, context: { pct: 0.2 }, model: 'Sonnet 4.6' }],
      agents: [{ source: 'antigravity', state: 'thinking' }],
    })).toBe('antigravity')
    expect(pickMascotFamily({
      chats: [{ working: false, context: { pct: 0.2 }, model: 'GPT-5.4', source: 'codex' }],
      agents: [{ source: 'claude', state: 'tool' }],
    })).toBe('claude')
    expect(pickMascotFamily({
      chats: [{ working: false, context: { pct: 0.2 }, model: 'GPT-5.4', source: 'codex' }],
    })).toBe('codex')
  })

  it('geminiBusy y antigravityBusy detectan actividad por familia', () => {
    expect(geminiBusy(null)).toBe(false)
    expect(geminiBusy({ chats: [{ working: false, context: { pct: 0.1 }, model: 'Gemini 2.5 Pro' }] })).toBe(false)
    expect(geminiBusy({ chats: [{ working: true, context: { pct: 0.1 }, model: 'Gemini 2.5 Pro' }] })).toBe(true)
    expect(geminiBusy({ chats: [{ working: true, context: { pct: 0.1 }, source: 'gemini', model: 'Gemini 2.5' }] })).toBe(true)
    expect(geminiBusy({ chats: [{ working: true, context: { pct: 0.1 }, source: 'antigravity', model: 'Gemini 2.5' }] })).toBe(false)

    expect(antigravityBusy(null)).toBe(false)
    expect(antigravityBusy({})).toBe(false)
    expect(antigravityBusy({ chats: [{ working: false, context: { pct: 0.2 }, source: 'antigravity' }] })).toBe(false)
    expect(antigravityBusy({ chats: [{ working: true, context: { pct: 0.2 }, source: 'antigravity', model: 'Gemini 2.5' }] })).toBe(true)
    for (const state of ['starting', 'thinking', 'tool', 'waiting']) {
      expect(antigravityBusy({ agents: [{ source: 'antigravity', state }] })).toBe(true)
    }
    expect(antigravityBusy({ agents: [{ source: 'antigravity', state: 'done' }] })).toBe(false)
  })

  it('renderiza Mascot por familia y las insignias con cuadriculas 14x12', () => {
    for (const fam of MASCOT_FAMILIES) {
      expect(GRIDS[fam]).toHaveLength(12)
      for (const row of GRIDS[fam]) expect(row).toHaveLength(14)
    }
    const codexHtml = renderToStaticMarkup(createElement(Mascot, { family: 'codex', state: 'working' }))
    expect(codexHtml).toContain('mascot-family-codex')
    expect(codexHtml).toContain('aria-label="Codex está trabajando"')

    const geminiHtml = renderToStaticMarkup(createElement(Mascot, { family: 'gemini', state: 'thinking' }))
    expect(geminiHtml).toContain('mascot-family-gemini')
    expect(geminiHtml).toContain('aria-label="Gemini está pensando"')

    const agHtml = renderToStaticMarkup(createElement(Mascot, { family: 'antigravity', state: 'working' }))
    expect(agHtml).toContain('mascot-family-antigravity')
    expect(agHtml).toContain('aria-label="Antigravity está trabajando"')
    expect(agHtml).toContain('m-prop-halo')

    const badgeHtml = renderToStaticMarkup(createElement(GeminiBadge))
    expect(badgeHtml).toContain('gemini-badge')
    expect(badgeHtml).toContain('aria-label="Gemini trabajando"')

    const agBadgeHtml = renderToStaticMarkup(createElement(AntigravityBadge))
    expect(agBadgeHtml).toContain('antigravity-badge')
    expect(agBadgeHtml).toContain('aria-label="Antigravity trabajando"')
    expect(agBadgeHtml).toContain('#14102E')
    expect(agBadgeHtml).toContain('#7C5CFF')
    expect(agBadgeHtml).toContain('#38BDF8')
  })

  it('renderiza Mascot de Codex con nube azul, visor terminal y prompt >_', () => {
    const html = renderToStaticMarkup(createElement(Mascot, { family: 'codex', state: 'working', level: 4 }))
    expect(html).toContain('viewBox="0 0 24 24"')
    expect(html).toContain('m-codex-head')
    expect(html).toContain('m-codex-visor')
    expect(html).toContain('m-codex-cursor')
    expect(html).toContain('m-codex-arm-l')
    expect(html).toContain('m-codex-arm-r')
    expect(html).toContain('#4B74F5')
    expect(html).toContain('#8AB2FF')
    expect(html).toContain('#111A3D')
    expect(html).toContain('#5CE1E6')
    expect(html).toContain('m-ring')
    expect(html).toContain('m-sweat')

    const sleepHtml = renderToStaticMarkup(createElement(Mascot, { family: 'codex', state: 'sleeping' }))
    expect(sleepHtml).toContain('m-codex-sleep')
    expect(sleepHtml).toContain('m-z')
    expect(sleepHtml).not.toContain('m-codex-cursor')

    const thinkHtml = renderToStaticMarkup(createElement(Mascot, { family: 'codex', state: 'thinking' }))
    expect(thinkHtml).toContain('m-codex-thinking')
    expect(thinkHtml).toContain('m-dot-1')

    const errHtml = renderToStaticMarkup(createElement(Mascot, { family: 'codex', state: 'error' }))
    expect(errHtml).toContain('m-codex-error')
    expect(errHtml).toContain('#FF8A80')
  })

  it('renderiza Mascot de Gemini con estrella de 4 puntas y gradientes oficiales', () => {
    const html = renderToStaticMarkup(createElement(Mascot, { family: 'gemini', state: 'working', announce: true }))
    expect(html).toContain('viewBox="0 0 24 24"')
    expect(html).toContain('m-gemini-star')
    expect(html).toContain('m-gemini-orbit')
    expect(html).toContain('m-glint')
    expect(html).toContain('#3B82F6')
    expect(html).toContain('#FA4248')
    expect(html).toContain('#FBBC04')
    expect(html).toContain('#34A853')
    expect(html).toContain('radialGradient')
    expect(html).toContain('clipPath')

    const sleepHtml = renderToStaticMarkup(createElement(Mascot, { family: 'gemini', state: 'sleeping' }))
    expect(sleepHtml).toContain('m-z')
    expect(sleepHtml).not.toContain('m-gemini-orbit')

    const errHtml = renderToStaticMarkup(createElement(Mascot, { family: 'gemini', state: 'error' }))
    expect(errHtml).toContain('m-gemini-error-flare')
  })

  it('usa IDs únicos por instancia en SVG para gemini y antigravity y renderiza badges', () => {
    const multiMascots = renderToStaticMarkup(
      createElement('div', null,
        createElement(Mascot, { family: 'gemini', state: 'happy' }),
        createElement(Mascot, { family: 'gemini', state: 'working' }),
        createElement(Mascot, { family: 'antigravity', state: 'happy' }),
        createElement(Mascot, { family: 'antigravity', state: 'working' }),
      ),
    )
    const clipIds = [...multiMascots.matchAll(/clipPath id="([^"]+)"/g)].map((m) => m[1])
    expect(clipIds).toHaveLength(4)
    expect(new Set(clipIds).size).toBe(4)

    const glowIds = [...multiMascots.matchAll(/radialGradient id="([^"]+)"/g)].map((m) => m[1])
    expect(glowIds).toHaveLength(4)
    expect(new Set(glowIds).size).toBe(4)

    const codexBadgeHtml = renderToStaticMarkup(createElement(CodexBadge))
    expect(codexBadgeHtml).toContain('provider-badge codex-badge')
    expect(codexBadgeHtml).toContain('#111A3D')
    expect(codexBadgeHtml).toContain('#4669E8')
    expect(codexBadgeHtml).toContain('#5CE1E6')

    const geminiBadgeHtml = renderToStaticMarkup(createElement(GeminiBadge))
    expect(geminiBadgeHtml).toContain('provider-badge gemini-badge')
    expect(geminiBadgeHtml).toContain('#0F172A')
    expect(geminiBadgeHtml).toContain('#FA4248')
    expect(geminiBadgeHtml).toContain('#FBBC04')
    expect(geminiBadgeHtml).toContain('#34A853')
    expect(geminiBadgeHtml).toContain('#3B82F6')

    const agBadgeHtml = renderToStaticMarkup(createElement(AntigravityBadge))
    expect(agBadgeHtml).toContain('provider-badge antigravity-badge')
    expect(agBadgeHtml).toContain('#14102E')
    expect(agBadgeHtml).toContain('#7C5CFF')
    expect(agBadgeHtml).toContain('#38BDF8')
  })
})

describe('poses de la mascota y etiquetas de actividad', () => {
  it('poseForTool asigna cada herramienta a la pose correcta', () => {
    expect(poseForTool(null)).toBe('cooking')
    expect(poseForTool('')).toBe('cooking')
    expect(poseForTool('  ')).toBe('cooking')
    expect(poseForTool('Read')).toBe('sherlock')
    expect(poseForTool('Grep')).toBe('sherlock')
    expect(poseForTool('Glob')).toBe('sherlock')
    expect(poseForTool('WebSearch')).toBe('sherlock')
    expect(poseForTool('ls')).toBe('sherlock')
    expect(poseForTool('ls_dir')).toBe('sherlock')
    expect(poseForTool('Edit')).toBe('working')
    expect(poseForTool('Write')).toBe('working')
    expect(poseForTool('apply_patch')).toBe('working')
    expect(poseForTool('Bash')).toBe('cooking')
    expect(poseForTool('cargo test')).toBe('cooking')
    expect(poseForTool('Agent')).toBe('wizard')
    expect(poseForTool('mcp__loom__status')).toBe('wizard')
    expect(poseForTool('loom_route')).toBe('wizard')
    expect(poseForTool('unknown_tool')).toBe('cooking')
  })

  it('pickMascotPose elige la pose segun estado, anuncio, fuente loom y herramienta', () => {
    expect(pickMascotPose(null, 'sleeping')).toBe('sleeping')
    expect(pickMascotPose(null, 'waiting')).toBe('headphones')
    expect(pickMascotPose(null, 'happy')).toBe('coffee')
    expect(pickMascotPose(null, 'thinking')).toBe('thinking')
    expect(pickMascotPose(null, 'working', true)).toBe('wizard')
    expect(pickMascotPose(null, 'error', true)).toBe('working')
    expect(pickMascotPose({ chats: [{ working: false, context: { pct: 0.9 } }] }, 'alert', true)).toBe('coffee')
    expect(pickMascotPose({ chats: [{ working: true, context: { pct: 0.9 } }] }, 'alert')).toBe('cooking')
    expect(pickMascotPose({ chats: [{ working: true, context: { pct: 0.2 }, source: 'loom' }] }, 'working')).toBe('wizard')
    expect(pickMascotPose({ agents: [{ source: 'claude', state: 'tool', tool: 'Grep' }] }, 'tool')).toBe('sherlock')
    expect(pickMascotPose({ agents: [{ source: 'claude', state: 'tool', tool: 'Edit' }] }, 'working')).toBe('working')
    expect(activeToolOf({ agents: [{ source: 'claude', state: 'tool', tool: '  Bash  ' }] })).toBe('Bash')
    expect(activeToolOf({ agents: [{ source: 'claude', state: 'thinking', tool: 'Bash' }] })).toBeNull()
  })

  it('poseActivityLabel formatea etiquetas en espanol y solo agrega herramienta en poses de accion', () => {
    expect(poseActivityLabel('sleeping', 'Bash')).toBe('Descansando')
    expect(poseActivityLabel('thinking', 'Bash')).toBe('Pensando')
    expect(poseActivityLabel('coffee', 'Read')).toBe('En pausa')
    expect(poseActivityLabel('headphones', 'Edit')).toBe('Esperando')
    expect(poseActivityLabel('cooking', 'Bash')).toBe('Cocinando · Bash')
    expect(poseActivityLabel('sherlock', 'Grep')).toBe('Investigando · Grep')
    expect(poseActivityLabel('working', 'Edit')).toBe('Programando · Edit')
    expect(poseActivityLabel('wizard', 'Agent')).toBe('Orquestando · Agent')
    expect(poseActivityLabel('cooking', '   ')).toBe('Cocinando')
  })

  it('renderiza SSR de las 32 combinaciones (4 familias x 8 poses) mas error y alert', () => {
    expect(MASCOT_FAMILIES).toHaveLength(4)
    expect(MASCOT_POSES).toHaveLength(8)

    for (const family of MASCOT_FAMILIES) {
      for (const pose of MASCOT_POSES) {
        const html = renderToStaticMarkup(createElement(Mascot, { family, pose, state: 'working' }))
        expect(html).toContain('viewBox="0 0 24 24"')
        expect(html).toContain(`mascot-family-${family}`)
        expect(html).toContain(`mascot-pose-${pose}`)
      }
      const errHtml = renderToStaticMarkup(createElement(Mascot, { family, pose: 'working', state: 'error' }))
      expect(errHtml).toContain('mascot-error')
      expect(errHtml).toContain('m-x')

      const alertHtml = renderToStaticMarkup(createElement(Mascot, { family, pose: 'cooking', state: 'alert', level: 4 }))
      expect(alertHtml).toContain('mascot-alert')
      expect(alertHtml).toContain('m-alert')
      expect(alertHtml).toContain('m-ring')
      expect(alertHtml).toContain('m-sweat')
    }
  })
})
