import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import request from 'supertest'
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createApp } from './app.js'

describe('Task 04: Comprehensive QA Test Suite', () => {
  let tmpDir
  let storePath
  let app

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'recruitment-qa-t4-'))
    storePath = path.join(tmpDir, 'api-applications.json')
    app = createApp({ storePath })
  })

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  })

  describe('A. Valid Workflow Transitions (Recruiter)', () => {
    it('allows open -> pending, pending -> open, open -> closed, and pending -> closed', async () => {
      // APPLICATION-0011 starts open: open -> pending -> open -> closed
      const r1 = await request(app)
        .patch('/api/applications/APPLICATION-0011/status')
        .set('x-actor-role', 'recruiter')
        .send({ status: 'pending' })
      expect(r1.status).toBe(200)
      expect(r1.body.record.status).toBe('pending')

      const r2 = await request(app)
        .patch('/api/applications/APPLICATION-0011/status')
        .set('x-actor-role', 'recruiter')
        .send({ status: 'open' })
      expect(r2.status).toBe(200)
      expect(r2.body.record.status).toBe('open')

      const r3 = await request(app)
        .patch('/api/applications/APPLICATION-0011/status')
        .set('x-actor-role', 'recruiter')
        .send({ status: 'closed' })
      expect(r3.status).toBe(200)
      expect(r3.body.record.status).toBe('closed')

      // APPLICATION-0001 starts pending: pending -> closed
      const r4 = await request(app)
        .patch('/api/applications/APPLICATION-0001/status')
        .set('x-actor-role', 'recruiter')
        .send({ status: 'closed' })
      expect(r4.status).toBe(200)
      expect(r4.body.record.status).toBe('closed')
    })
  })

  describe('B. Invalid Workflow Transitions', () => {
    it('rejects closed -> open and closed -> pending (409 Conflict)', async () => {
      // APPLICATION-0004 is closed
      const toOpen = await request(app)
        .patch('/api/applications/APPLICATION-0004/status')
        .set('x-actor-role', 'recruiter')
        .send({ status: 'open' })
      expect(toOpen.status).toBe(409)
      expect(toOpen.body.error).toBe('DENIED: transition closed->open not allowed')

      const toPending = await request(app)
        .patch('/api/applications/APPLICATION-0004/status')
        .set('x-actor-role', 'recruiter')
        .send({ status: 'pending' })
      expect(toPending.status).toBe(409)
      expect(toPending.body.error).toBe(
        'DENIED: transition closed->pending not allowed'
      )
    })

    it('rejects invalid status values and missing/non-existent application IDs', async () => {
      const invalidStatus = await request(app)
        .patch('/api/applications/APPLICATION-0001/status')
        .set('x-actor-role', 'recruiter')
        .send({ status: 'rejected' })
      expect(invalidStatus.status).toBe(400)
      expect(invalidStatus.body.error).toBe('DENIED: unknown status')

      const missingStatus = await request(app)
        .patch('/api/applications/APPLICATION-0001/status')
        .set('x-actor-role', 'recruiter')
        .send({})
      expect(missingStatus.status).toBe(400)
      expect(missingStatus.body.error).toBe('Missing required field: status')

      const nonExistent = await request(app)
        .patch('/api/applications/APPLICATION-9999/status')
        .set('x-actor-role', 'recruiter')
        .send({ status: 'open' })
      expect(nonExistent.status).toBe(404)
      expect(nonExistent.body.error).toBe('Application not found')
    })
  })

  describe('C. Unauthorized Access (Viewer vs Recruiter)', () => {
    it('denies all status transitions for Viewer (403 Forbidden) and defaults omitted actor to viewer', async () => {
      const viewerPendingToOpen = await request(app)
        .patch('/api/applications/APPLICATION-0001/status')
        .set('x-actor-role', 'viewer')
        .send({ status: 'open' })
      expect(viewerPendingToOpen.status).toBe(403)
      expect(viewerPendingToOpen.body.error).toBe(
        'DENIED: only recruiter can change status'
      )

      const viewerOpenToClosed = await request(app)
        .patch('/api/applications/APPLICATION-0011/status')
        .set('x-actor-role', 'viewer')
        .send({ status: 'closed' })
      expect(viewerOpenToClosed.status).toBe(403)

      // Omitted actor header/body defaults safely to viewer
      const omittedActor = await request(app)
        .patch('/api/applications/APPLICATION-0001/status')
        .send({ status: 'open' })
      expect(omittedActor.status).toBe(403)
      expect(omittedActor.body.actor_role).toBe('viewer')
    })
  })

  describe('D. Input Validation', () => {
    it('rejects empty body, missing fields, duplicate ID, invalid role/reviewer_role/status, and malformed JSON', async () => {
      const empty = await request(app).post('/api/applications').send({})
      expect(empty.status).toBe(400)

      const missing = await request(app)
        .post('/api/applications')
        .send({ application_id: 'APPLICATION-0030', role: 'owner' })
      expect(missing.status).toBe(400)
      expect(missing.body.details).toContain('missing_required:status')
      expect(missing.body.details).toContain('missing_required:submitted_date')
      expect(missing.body.details).toContain('missing_required:reviewer_role')

      const dup = await request(app).post('/api/applications').send({
        application_id: 'APPLICATION-0001',
        role: 'owner',
        status: 'pending',
        submitted_date: 'Submitted Date 1',
        reviewer_role: 'recruiter',
      })
      expect(dup.status).toBe(409)

      const badEnums = await request(app).post('/api/applications').send({
        application_id: 'APPLICATION-0031',
        role: 'manager',
        status: 'draft',
        submitted_date: '2026-12-20',
        reviewer_role: 'superadmin',
      })
      expect(badEnums.status).toBe(400)
      expect(badEnums.body.details).toContain('invalid_role')
      expect(badEnums.body.details).toContain('invalid_status')
      expect(badEnums.body.details).toContain('invalid_reviewer_role')

      const badJson = await request(app)
        .post('/api/applications')
        .set('Content-Type', 'application/json')
        .send('{bad json')
      expect(badJson.status).toBe(400)
      expect(badJson.body.error).toBe('Invalid JSON payload')
    })
  })

  describe('E. Dashboard Data Consistency & API Filtering', () => {
    it('maintains accurate counts and combined status + search filters after updates', async () => {
      // Initially: 9 open, 10 pending, 5 closed
      const openBefore = await request(app).get('/api/applications?status=open')
      expect(openBefore.body.count).toBe(9)

      // Transition APPLICATION-0001 from pending -> open
      await request(app)
        .patch('/api/applications/APPLICATION-0001/status')
        .set('x-actor-role', 'recruiter')
        .send({ status: 'open' })

      const openAfter = await request(app).get('/api/applications?status=open')
      const pendingAfter = await request(app).get(
        '/api/applications?status=pending'
      )
      expect(openAfter.body.count).toBe(10)
      expect(pendingAfter.body.count).toBe(9)

      // Combined status + search filter
      const combined = await request(app).get(
        '/api/applications?status=open&search=APPLICATION-0001'
      )
      expect(combined.status).toBe(200)
      expect(combined.body.count).toBe(1)
      expect(combined.body.records[0].application_id).toBe('APPLICATION-0001')
    })
  })
})
