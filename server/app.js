import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cors from 'cors'
import {
  validateRecord,
  attemptTransition,
  isIsoDate,
} from '../src/portal/workflowEngine.js'
import { createJsonStore } from './store.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DIST_DIR = path.resolve(__dirname, '..', 'dist')

export function createApp(options = {}) {
  const store = options.store || createJsonStore(options.storePath)
  const app = express()

  app.use(cors())
  app.use(express.json())

  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({
        error: 'Invalid JSON payload',
        details: err.message,
      })
    }
    return next(err)
  })

  app.get('/api/health', (_req, res) => {
    const records = store.readAll()
    res.json({
      status: 'ok',
      service: 'recruitment-portal-api',
      records: records.length,
    })
  })

  app.get('/api/applications', (req, res) => {
    const records = store.readAll()
    const { status, role, reviewer_role, search } = req.query

    const filtered = records.filter((item) => {
      if (status && item.status !== status) return false
      if (role && item.role !== role) return false
      if (reviewer_role && item.reviewer_role !== reviewer_role) return false
      if (search) {
        const q = String(search).toLowerCase()
        const matchId = item.application_id.toLowerCase().includes(q)
        const matchDate = item.submitted_date.toLowerCase().includes(q)
        if (!matchId && !matchDate) return false
      }
      return true
    })

    res.json({
      count: filtered.length,
      records: filtered,
      note: 'Synthetic practice dataset; placeholder submitted_date values are preserved as supplied.',
    })
  })

  app.get('/api/applications/:id', (req, res) => {
    const records = store.readAll()
    const record = records.find((r) => r.application_id === req.params.id)
    if (!record) {
      return res.status(404).json({
        error: 'Application not found',
        application_id: req.params.id,
      })
    }

    const warnings = isIsoDate(record.submitted_date)
      ? []
      : ['submitted_date_not_iso_placeholder_preserved']

    return res.json({ record, warnings })
  })

  app.post('/api/applications', (req, res) => {
    const payload = req.body
    if (!payload || typeof payload !== 'object' || Array.isArray(payload) || Object.keys(payload).length === 0) {
      return res.status(400).json({
        error: 'Empty or missing application payload',
        details: [
          'missing_required:application_id',
          'missing_required:role',
          'missing_required:status',
          'missing_required:submitted_date',
          'missing_required:reviewer_role',
        ],
      })
    }

    const records = store.readAll()
    const existingIds = new Set(records.map((r) => r.application_id))
    const validation = validateRecord(payload, existingIds)

    if (!validation.valid) {
      const isDuplicate = validation.errors.includes('duplicate_application_id')
      return res.status(isDuplicate ? 409 : 400).json({
        error: isDuplicate
          ? 'Duplicate application_id'
          : 'Application validation failed',
        details: validation.errors,
      })
    }

    const newRecord = {
      application_id: payload.application_id,
      role: payload.role,
      status: payload.status,
      submitted_date: payload.submitted_date,
      reviewer_role: payload.reviewer_role,
    }

    const updated = [...records, newRecord]
    store.writeAll(updated)

    return res.status(201).json({
      message: 'Application created',
      record: newRecord,
      warnings: validation.warnings,
    })
  })

  app.patch('/api/applications/:id/status', (req, res) => {
    const records = store.readAll()
    const idx = records.findIndex((r) => r.application_id === req.params.id)
    if (idx === -1) {
      return res.status(404).json({
        error: 'Application not found',
        application_id: req.params.id,
      })
    }

    const nextStatus = req.body?.status
    if (!nextStatus || String(nextStatus).trim() === '') {
      return res.status(400).json({
        error: 'Missing required field: status',
      })
    }

    const actorRole =
      req.body?.actor_role ?? req.headers['x-actor-role'] ?? 'viewer'
    const currentRecord = records[idx]
    const result = attemptTransition(currentRecord, actorRole, nextStatus)

    if (!result.ok) {
      let statusCode = 409
      if (actorRole !== 'recruiter') statusCode = 403
      else if (result.message.includes('unknown status')) statusCode = 400

      return res.status(statusCode).json({
        error: result.message,
        actor_role: actorRole,
        application_id: currentRecord.application_id,
        current_status: currentRecord.status,
        requested_status: nextStatus,
      })
    }

    if (!result.noOp) {
      records[idx] = { ...currentRecord, status: nextStatus }
      store.writeAll(records)
    }

    return res.json({
      message: result.message,
      actor_role: actorRole,
      record: records[idx],
    })
  })

  app.post('/api/reset', (_req, res) => {
    const records = store.reset()
    res.json({
      message: 'Reset to original 24 synthetic records',
      count: records.length,
    })
  })

  if (fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    app.use(express.static(DIST_DIR))
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'))
    })
  }

  return app
}
