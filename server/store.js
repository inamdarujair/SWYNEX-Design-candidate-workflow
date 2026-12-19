import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT_DIR = path.resolve(__dirname, '..')

const SOURCE_JSON_PATH = path.join(ROOT_DIR, 'data', 'mock-input.json')
const DEFAULT_STORE_PATH = path.join(ROOT_DIR, 'output', 'api-applications.json')

export function readSourceApplications() {
  const raw = fs.readFileSync(SOURCE_JSON_PATH, 'utf8')
  return JSON.parse(raw)
}

export function createJsonStore(storePath = DEFAULT_STORE_PATH) {
  function ensureInitialized() {
    if (!fs.existsSync(storePath)) {
      fs.mkdirSync(path.dirname(storePath), { recursive: true })
      const initial = readSourceApplications()
      fs.writeFileSync(storePath, JSON.stringify(initial, null, 2), 'utf8')
    }
  }

  function readAll() {
    ensureInitialized()
    const raw = fs.readFileSync(storePath, 'utf8')
    return JSON.parse(raw)
  }

  function writeAll(records) {
    fs.mkdirSync(path.dirname(storePath), { recursive: true })
    fs.writeFileSync(storePath, JSON.stringify(records, null, 2), 'utf8')
  }

  function reset() {
    const initial = readSourceApplications()
    writeAll(initial)
    return initial
  }

  return {
    storePath,
    readAll,
    writeAll,
    reset,
  }
}
