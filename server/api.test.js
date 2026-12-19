import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import request from 'supertest'
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createApp } from './app.js'

describe('Task 02: Recruitment Portal REST API', () => {
  let tmpDir
  let storePath
  let app

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'recruitment-api-test-'))
    storePath = path.join(tmpDir, 'api-applications.json')
    app = createApp({ storePath })
  })

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  })

  it('GET /api/health returns service status and 24 supplied records', async () => {
    const res = await request(app).get('/api/health')
    expect(res.status).toBe(200)
    expect(res.body.status).toBe('ok')
    expect(res.body.records).toBe(24)
  })

  it('GET /api/applications lists all 24 records and supports query filters', async () => {
    const allRes = await request(app).get('/api/applications')
    expect(allRes.status).toBe(200)
    expect(allRes.body.count).toBe(24)
    expect(allRes.body.records).toHaveLength(24)

    const closedRes = await request(app).get('/api/applications?status=closed')
    expect(closedRes.status).toBe(200)
    expect(closedRes.body.count).toBe(5)
    expect(closedRes.body.records.every((r) => r.status === 'closed')).toBe(true)
  })

  it('GET /api/applications/:id retrieves one record with placeholder date warning or 404', async () => {
    const res = await request(app).get('/api/applications/APPLICATION-0001')
    expect(res.status).toBe(200)
    expect(res.body.record.application_id).toBe('APPLICATION-0001')
    expect(res.body.warnings).toContain('submitted_date_not_iso_placeholder_preserved')

    const missing = await request(app).get('/api/applications/APPLICATION-9999')
    expect(missing.status).toBe(404)
    expect(missing.body.error).toBe('Application not found')
  })

  it('T01: POST /api/applications creates a valid synthetic application (201) and persists it', async () => {
    const payload = {
      application_id: 'APPLICATION-0025',
      role: 'requester',
      status: 'pending',
      submitted_date: '2026-12-19',
      reviewer_role: 'recruiter',
    }
    const createRes = await request(app).post('/api/applications').send(payload)
    expect(createRes.status).toBe(201)
    expect(createRes.body.record).toEqual(payload)

    const listRes = await request(app).get('/api/applications')
    expect(listRes.body.count).toBe(25)
  })

  it('T02: POST /api/applications rejects empty or missing input (400)', async () => {
    const emptyRes = await request(app).post('/api/applications').send({})
    expect(emptyRes.status).toBe(400)
    expect(emptyRes.body.error).toBe('Empty or missing application payload')

    const partialRes = await request(app)
      .post('/api/applications')
      .send({ application_id: 'APPLICATION-0026' })
    expect(partialRes.status).toBe(400)
    expect(partialRes.body.details).toContain('missing_required:role')
    expect(partialRes.body.details).toContain('missing_required:status')
  })

  it('POST /api/applications prevents duplicate IDs (409) and invalid schema values (400)', async () => {
    const dupRes = await request(app).post('/api/applications').send({
      application_id: 'APPLICATION-0001',
      role: 'owner',
      status: 'pending',
      submitted_date: 'Submitted Date 1',
      reviewer_role: 'recruiter',
    })
    expect(dupRes.status).toBe(409)
    expect(dupRes.body.error).toBe('Duplicate application_id')

    const badRes = await request(app).post('/api/applications').send({
      application_id: 'INVALID-1',
      role: 'admin',
      status: 'archived',
      submitted_date: '2026-12-19',
      reviewer_role: 'guest',
    })
    expect(badRes.status).toBe(400)
    expect(badRes.body.details).toContain('invalid_application_id_format')
    expect(badRes.body.details).toContain('invalid_role')
    expect(badRes.body.details).toContain('invalid_status')
  })

  it('T03 & workflow rules: PATCH /api/applications/:id/status enforces recruiter/viewer permissions and transitions', async () => {
    // Recruiter allowed transition: pending -> open
    const okRes = await request(app)
      .patch('/api/applications/APPLICATION-0001/status')
      .set('x-actor-role', 'recruiter')
      .send({ status: 'open' })
    expect(okRes.status).toBe(200)
    expect(okRes.body.record.status).toBe('open')

    // Viewer denied: 403 Forbidden
    const viewerRes = await request(app)
      .patch('/api/applications/APPLICATION-0002/status')
      .set('x-actor-role', 'viewer')
      .send({ status: 'closed' })
    expect(viewerRes.status).toBe(403)
    expect(viewerRes.body.error).toBe('DENIED: only recruiter can change status')

    // Closed terminal state denied: 409 Conflict
    const closedRes = await request(app)
      .patch('/api/applications/APPLICATION-0004/status')
      .set('x-actor-role', 'recruiter')
      .send({ status: 'open' })
    expect(closedRes.status).toBe(409)
    expect(closedRes.body.error).toBe('DENIED: transition closed->open not allowed')

    // Unknown status denied: 400 Bad Request
    const invalidStatusRes = await request(app)
      .patch('/api/applications/APPLICATION-0001/status')
      .set('x-actor-role', 'recruiter')
      .send({ status: 'approved' })
    expect(invalidStatusRes.status).toBe(400)
    expect(invalidStatusRes.body.error).toBe('DENIED: unknown status')
  })

  it('POST /api/reset restores the baseline 24 synthetic records', async () => {
    await request(app).post('/api/applications').send({
      application_id: 'APPLICATION-0025',
      role: 'owner',
      status: 'open',
      submitted_date: '2026-12-19',
      reviewer_role: 'recruiter',
    })
    const resetRes = await request(app).post('/api/reset')
    expect(resetRes.status).toBe(200)
    expect(resetRes.body.count).toBe(24)
  })
})
