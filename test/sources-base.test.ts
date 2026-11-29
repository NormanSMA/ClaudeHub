import { describe, it, expect } from 'vitest'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { modelName } from '../src/core/models'
import { sanitize, DEFAULTS } from '../src/core/config'
import { codexSessionsDir, geminiTmpDir } from '../src/core/paths'
import { sourceOf, type Rec } from '../src/core/types'

const rec = (extra: Partial<Rec> = {}): Rec => ({
  id: 'a',
  ts: 1,
  model: 'm',
  input: 0,
  cacheWrite: 0,
  cacheRead: 0,
  output: 0,
  session: 's',
  project: 'p',
  role: 'orchestrator',
  ...extra,
})

describe('sourceOf', () => {
  it('sin source es claude', () => {
    expect(sourceOf(rec())).toBe('claude')
    expect(sourceOf(rec({ source: 'codex' }))).toBe('codex')
  })
})

describe('modelName gpt y gemini', () => {
  it('reconoce gpt', () => {
    expect(modelName('gpt-6.1-sol')).toBe('GPT 6.1 Sol')
    expect(modelName('gpt-6-luna')).toBe('GPT 6 Luna')
  })
  it('reconoce gemini', () => {
    expect(modelName('gemini-3-flash-preview')).toBe('Gemini 3 Flash')
    expect(modelName('gemini-3.8-flash')).toBe('Gemini 3.8 Flash')
    expect(modelName('gemini-4-hydrogen')).toBe('Gemini 4 Hydrogen')
    expect(modelName('gemini-4-argon')).toBe('Gemini 4 Argon')
    expect(modelName('gemini-3.1-flash-image')).toBe('Gemini 3.1 Flash Image')
    expect(modelName('gemini-2.5-flash-image')).toBe('Gemini 2.5 Flash Image')
  })
  it('reconoce deepseek y jev', () => {
    expect(modelName('deepseek-v4.1-flash-free')).toBe('DeepSeek V4.1 Flash Free')
    expect(modelName('deepseek-v4-pro')).toBe('DeepSeek V4 Pro')
    expect(modelName('jev-latest')).toBe('Jev Latest')
  })
  it('no rompe claude ni ids desconocidos', () => {
    expect(modelName('claude-opus-5-5')).toBe('Opus 5.5')
    expect(modelName('algo-raro')).toBe('algo-raro')
  })
})

describe('rutas de fuentes', () => {
  it('usan la variable de entorno o la carpeta del usuario', () => {
    const prev = { c: process.env.CODEX_SESSIONS_DIR, g: process.env.GEMINI_TMP_DIR }
    delete process.env.CODEX_SESSIONS_DIR
    delete process.env.GEMINI_TMP_DIR
    expect(codexSessionsDir()).toBe(join(homedir(), '.codex', 'sessions'))
    expect(geminiTmpDir()).toBe(join(homedir(), '.gemini', 'tmp'))
    process.env.CODEX_SESSIONS_DIR = 'X:\\codex'
    process.env.GEMINI_TMP_DIR = 'X:\\gemini'
    expect(codexSessionsDir()).toBe('X:\\codex')
    expect(geminiTmpDir()).toBe('X:\\gemini')
    if (prev.c === undefined) delete process.env.CODEX_SESSIONS_DIR
    else process.env.CODEX_SESSIONS_DIR = prev.c
    if (prev.g === undefined) delete process.env.GEMINI_TMP_DIR
    else process.env.GEMINI_TMP_DIR = prev.g
  })
})

describe('config de fuentes', () => {
  it('trae valores por defecto', () => {
    const c = sanitize({})
    expect(c.sources).toEqual({ codex: true, gemini: true, omniroute: false, antigravity: true, opencode: true, loom: true })
    expect(c.omniroute).toEqual({ container: 'omniroute', dbPath: '' })
    expect(c).toEqual(DEFAULTS)
  })
  it('acepta valores validos', () => {
    const c = sanitize({ sources: { codex: false, omniroute: true }, omniroute: { container: 'mi.omni-1', dbPath: ' C:\\db\\storage.sqlite ' } })
    expect(c.sources).toEqual({ codex: false, gemini: true, omniroute: true, antigravity: true, opencode: true, loom: true })
    expect(c.omniroute).toEqual({ container: 'mi.omni-1', dbPath: 'C:\\db\\storage.sqlite' })
  })
  it('rechaza container invalido y acota dbPath', () => {
    expect(sanitize({ omniroute: { container: 'a b; rm' } }).omniroute.container).toBe('omniroute')
    expect(sanitize({ omniroute: { container: 'x'.repeat(65) } }).omniroute.container).toBe('omniroute')
    expect(sanitize({ omniroute: { dbPath: 'a'.repeat(400) } }).omniroute.dbPath).toHaveLength(260)
    expect(sanitize({ sources: { codex: 'si' } }).sources.codex).toBe(true)
  })
})
