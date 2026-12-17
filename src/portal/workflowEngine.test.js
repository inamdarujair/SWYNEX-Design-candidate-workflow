import { describe, it, expect } from 'vitest'
import mockInput from '../../data/mock-input.json'
import {
  validateRecord,
  attemptTransition,
  runBuiltInValidationSuite,
  mapToConceptualCandidateState,
} from './workflowEngine'

describe('Recruitment Portal Workflow & Schema Validation', () => {
  it('T01: validates all 24 supplied records and flags placeholder dates without converting them', () => {
    const seen = new Set()
    for (const row of mockInput) {
      const res = validateRecord(row, seen)
      seen.add(row.application_id)
      expect(res.valid).toBe(true)
      expect(res.errors).toEqual([])
      expect(res.warnings).toContain('submitted_date_not_iso_placeholder_preserved')
    }
    expect(mockInput).toHaveLength(24)
  })

  it('T02: rejects empty or missing input and lists missing required fields', () => {
    const emptyRes = validateRecord({})
    expect(emptyRes.valid).toBe(false)
    expect(emptyRes.errors).toEqual([
      'missing_required:application_id',
      'missing_required:role',
      'missing_required:status',
      'missing_required:submitted_date',
      'missing_required:reviewer_role',
    ])

    const partialRes = validateRecord({ application_id: 'APPLICATION-0099' })
    expect(partialRes.valid).toBe(false)
    expect(partialRes.errors).toContain('missing_required:role')
    expect(partialRes.errors).toContain('missing_required:status')
  })

  it('T03: denies status transitions when actor is viewer (read-only)', () => {
    const res = attemptTransition(
      { application_id: 'APPLICATION-0001', status: 'pending' },
      'viewer',
      'closed'
    )
    expect(res.ok).toBe(false)
    expect(res.message).toBe('DENIED: only recruiter can change status')
  })

  it('T04: denies transitions out of terminal closed state even for recruiter', () => {
    const res = attemptTransition(
      { application_id: 'APPLICATION-0004', status: 'closed' },
      'recruiter',
      'open'
    )
    expect(res.ok).toBe(false)
    expect(res.message).toContain('not allowed')
  })

  it('T05: rejects invalid IDs, roles, statuses, and duplicate IDs', () => {
    const res = validateRecord({
      application_id: 'BAD-ID',
      role: 'admin',
      status: 'unknown',
      submitted_date: '2026-12-17',
      reviewer_role: 'guest',
    })
    expect(res.valid).toBe(false)
    expect(res.errors).toContain('invalid_application_id_format')
    expect(res.errors).toContain('invalid_role')
    expect(res.errors).toContain('invalid_status')
    expect(res.errors).toContain('invalid_reviewer_role')

    const dup = validateRecord(mockInput[0], new Set(['APPLICATION-0001']))
    expect(dup.valid).toBe(false)
    expect(dup.errors).toContain('duplicate_application_id')
  })

  it('T06: allows valid recruiter transitions and idempotent no-op updates', () => {
    expect(attemptTransition({ status: 'open' }, 'recruiter', 'pending').ok).toBe(true)
    expect(attemptTransition({ status: 'pending' }, 'recruiter', 'open').ok).toBe(true)
    expect(attemptTransition({ status: 'open' }, 'recruiter', 'closed').ok).toBe(true)
    expect(attemptTransition({ status: 'pending' }, 'recruiter', 'closed').ok).toBe(true)
    const noop = attemptTransition({ status: 'pending' }, 'recruiter', 'pending')
    expect(noop.ok).toBe(true)
    expect(noop.noOp).toBe(true)
  })

  it('runs the built-in 6-case validation suite with all PASS results', () => {
    const suite = runBuiltInValidationSuite(mockInput)
    expect(suite).toHaveLength(6)
    expect(suite.every((t) => t.pass_fail === 'PASS')).toBe(true)
  })

  it('maps source statuses to conceptual candidate states', () => {
    expect(mapToConceptualCandidateState('open')).toBe('submitted')
    expect(mapToConceptualCandidateState('pending')).toBe('awaiting_review')
    expect(mapToConceptualCandidateState('closed')).toBe('closed')
  })
})
