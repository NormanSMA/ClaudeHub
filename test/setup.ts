import { mkdtempSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

// las pruebas nunca leen la carpeta de datos real del usuario (config.json, limites, cache)
if (!process.env.CLAUDEHUB_DATA) process.env.CLAUDEHUB_DATA = mkdtempSync(join(tmpdir(), 'claudehub-test-'))
if (!process.env.CODEX_SESSIONS_DIR) process.env.CODEX_SESSIONS_DIR = join(process.env.CLAUDEHUB_DATA, 'codex-empty')
if (!process.env.GEMINI_TMP_DIR) process.env.GEMINI_TMP_DIR = join(process.env.CLAUDEHUB_DATA, 'gemini-empty')
if (!process.env.ANTIGRAVITY_DIR) process.env.ANTIGRAVITY_DIR = join(process.env.CLAUDEHUB_DATA, 'antigravity-empty')
if (!process.env.OPENCODE_DB_PATH) process.env.OPENCODE_DB_PATH = join(process.env.CLAUDEHUB_DATA, 'opencode-empty.db')
if (!process.env.LOOM_RUNS_FILE) process.env.LOOM_RUNS_FILE = join(process.env.CLAUDEHUB_DATA, 'loom-runs-empty.jsonl')
