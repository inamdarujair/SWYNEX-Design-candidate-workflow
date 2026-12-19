import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApp } from './app.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT_DIR = path.resolve(__dirname, '..')

const app = createApp()
const server = app.listen(0, async () => {
  const { port } = server.address()
  const base = `http://127.0.0.1:${port}`
  const log = []

  async function hit(label, method, url, body, headers = {}) {
    const res = await fetch(base + url, {
      method,
      headers: { 'Content-Type': 'application/json', ...headers },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
    const json = await res.json()
    log.push(`=== ${label} ===`)
    log.push(`${method} ${url} -> HTTP ${res.status}`)
    log.push(JSON.stringify(json, null, 2))
    log.push('')
    return { status: res.status, json }
  }

  try {
    await hit('Health Check', 'GET', '/api/health')
    const listAll = await hit(
      'List All Applications (Baseline)',
      'GET',
      '/api/applications'
    )
    await hit(
      'Get Single Application (APPLICATION-0001)',
      'GET',
      '/api/applications/APPLICATION-0001'
    )
    const t01 = await hit(
      'T01: Create Valid Application (APPLICATION-0025)',
      'POST',
      '/api/applications',
      {
        application_id: 'APPLICATION-0025',
        role: 'requester',
        status: 'pending',
        submitted_date: '2026-12-19',
        reviewer_role: 'recruiter',
      }
    )
    const t02 = await hit(
      'T02: Reject Empty Payload',
      'POST',
      '/api/applications',
      {}
    )
    const dup = await hit(
      'Duplicate ID Rejection (APPLICATION-0001)',
      'POST',
      '/api/applications',
      {
        application_id: 'APPLICATION-0001',
        role: 'owner',
        status: 'pending',
        submitted_date: 'Submitted Date 1',
        reviewer_role: 'recruiter',
      }
    )
    const recruiterOk = await hit(
      'Recruiter Valid Status Update (APPLICATION-0001 pending -> open)',
      'PATCH',
      '/api/applications/APPLICATION-0001/status',
      { status: 'open' },
      { 'x-actor-role': 'recruiter' }
    )
    const t03 = await hit(
      'T03: Viewer Unauthorized Update (APPLICATION-0002 pending -> closed)',
      'PATCH',
      '/api/applications/APPLICATION-0002/status',
      { status: 'closed' },
      { 'x-actor-role': 'viewer' }
    )
    const closedErr = await hit(
      'Terminal Closed Update Rejection (APPLICATION-0004 closed -> open)',
      'PATCH',
      '/api/applications/APPLICATION-0004/status',
      { status: 'open' },
      { 'x-actor-role': 'recruiter' }
    )
    const invalidStatus = await hit(
      'Invalid Status Rejection (APPLICATION-0001 -> approved)',
      'PATCH',
      '/api/applications/APPLICATION-0001/status',
      { status: 'approved' },
      { 'x-actor-role': 'recruiter' }
    )
    await hit('Reset Store to Baseline 24 Records', 'POST', '/api/reset')

    const outPath = path.join(ROOT_DIR, 'evidence', 'api-test-run.txt')
    fs.writeFileSync(outPath, log.join('\n'), 'utf8')

    console.log(
      JSON.stringify(
        {
          baseline_count: listAll.json.count,
          t01_create_status: t01.status,
          t02_empty_status: t02.status,
          duplicate_status: dup.status,
          recruiter_patch_status: recruiterOk.status,
          t03_viewer_patch_status: t03.status,
          closed_terminal_status: closedErr.status,
          invalid_status_code: invalidStatus.status,
          evidence_file: 'evidence/api-test-run.txt',
        },
        null,
        2
      )
    )
  } finally {
    server.close()
  }
})
