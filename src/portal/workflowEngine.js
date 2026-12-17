export const REQUIRED_FIELDS = [
  'application_id',
  'role',
  'status',
  'submitted_date',
  'reviewer_role',
]

export const VALID_ROLES = ['owner', 'agent', 'requester']
export const VALID_STATUSES = ['open', 'pending', 'closed']
export const VALID_REVIEWERS = ['recruiter', 'viewer']

export const ALLOWED_TRANSITIONS = {
  open: ['pending', 'closed'],
  pending: ['open', 'closed'],
  closed: [],
}

export const CONCEPTUAL_CANDIDATE_STATES = [
  {
    key: 'draft',
    label: 'Draft',
    description: 'Conceptual pre-submission state (not present in source CSV).',
  },
  {
    key: 'submitted',
    label: 'Submitted',
    description: 'Mapped from source status "open" — active in recruiter queue.',
  },
  {
    key: 'awaiting_review',
    label: 'Awaiting Review',
    description: 'Mapped from source status "pending" — awaiting review or decision.',
  },
  {
    key: 'decision_recorded',
    label: 'Decision Recorded',
    description: 'Conceptual decision milestone prior to closure.',
  },
  {
    key: 'closed',
    label: 'Closed',
    description: 'Mapped from source status "closed" — terminal state.',
  },
]

export function isIsoDate(value) {
  if (typeof value !== 'string') return false
  return /^\d{4}-\d{2}-\d{2}(T.*)?$/.test(value.trim())
}

export function validateRecord(record, existingIds = new Set()) {
  const errors = []
  const warnings = []

  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return {
      valid: false,
      errors: ['invalid_record_type'],
      warnings: [],
    }
  }

  for (const field of REQUIRED_FIELDS) {
    const val = record[field]
    if (val === undefined || val === null || String(val).trim() === '') {
      errors.push(`missing_required:${field}`)
    }
  }

  const extraKeys = Object.keys(record).filter(
    (k) => !REQUIRED_FIELDS.includes(k)
  )
  if (extraKeys.length > 0) {
    errors.push(`unexpected_properties:${extraKeys.join(',')}`)
  }

  if (errors.length > 0) {
    return { valid: false, errors, warnings }
  }

  if (!/^APPLICATION-[0-9]{4}$/.test(String(record.application_id))) {
    errors.push('invalid_application_id_format')
  }

  if (!VALID_ROLES.includes(record.role)) {
    errors.push('invalid_role')
  }

  if (!VALID_STATUSES.includes(record.status)) {
    errors.push('invalid_status')
  }

  if (!VALID_REVIEWERS.includes(record.reviewer_role)) {
    errors.push('invalid_reviewer_role')
  }

  if (existingIds && existingIds.has(record.application_id)) {
    errors.push('duplicate_application_id')
  }

  if (!isIsoDate(record.submitted_date)) {
    warnings.push('submitted_date_not_iso_placeholder_preserved')
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  }
}

export function attemptTransition(record, actorRole, newStatus) {
  if (actorRole !== 'recruiter') {
    return {
      ok: false,
      message: 'DENIED: only recruiter can change status',
    }
  }

  const current = record?.status
  if (
    !VALID_STATUSES.includes(current) ||
    !VALID_STATUSES.includes(newStatus)
  ) {
    return {
      ok: false,
      message: 'DENIED: unknown status',
    }
  }

  if (current === newStatus) {
    return {
      ok: true,
      noOp: true,
      message: 'ACCEPTED: no-op',
    }
  }

  if (!ALLOWED_TRANSITIONS[current].includes(newStatus)) {
    return {
      ok: false,
      message: `DENIED: transition ${current}->${newStatus} not allowed`,
    }
  }

  return {
    ok: true,
    noOp: false,
    message: `ACCEPTED: ${current}->${newStatus}`,
  }
}

export function mapToConceptualCandidateState(status) {
  switch (status) {
    case 'open':
      return 'submitted'
    case 'pending':
      return 'awaiting_review'
    case 'closed':
      return 'closed'
    default:
      return 'draft'
  }
}

export function runBuiltInValidationSuite(sourceRecords) {
  // T01: Normal input (supplied 24 records)
  const seen = new Set()
  let validCount = 0
  let errorCount = 0
  let placeholderDateCount = 0

  for (const row of sourceRecords) {
    const res = validateRecord(row, seen)
    seen.add(row.application_id)
    if (res.valid) validCount += 1
    else errorCount += 1
    if (res.warnings.includes('submitted_date_not_iso_placeholder_preserved')) {
      placeholderDateCount += 1
    }
  }

  const t01Pass =
    sourceRecords.length === 24 &&
    validCount === 24 &&
    errorCount === 0 &&
    placeholderDateCount === 24

  // T02: Missing or empty input
  const missingRes = validateRecord({ application_id: 'APPLICATION-9999' })
  const expectedMissing = [
    'missing_required:role',
    'missing_required:status',
    'missing_required:submitted_date',
    'missing_required:reviewer_role',
  ]
  const t02Pass =
    !missingRes.valid &&
    expectedMissing.every((err) => missingRes.errors.includes(err))

  // T03: Constraint violation - viewer attempts pending -> closed
  const viewerAttempt = attemptTransition(
    { application_id: 'APPLICATION-0001', status: 'pending' },
    'viewer',
    'closed'
  )
  const t03Pass =
    !viewerAttempt.ok && viewerAttempt.message.includes('only recruiter')

  // T04: Terminal state constraint - recruiter attempts closed -> open
  const closedAttempt = attemptTransition(
    { application_id: 'APPLICATION-0004', status: 'closed' },
    'recruiter',
    'open'
  )
  const t04Pass =
    !closedAttempt.ok && closedAttempt.message.includes('not allowed')

  // T05: Invalid schema values
  const invalidSchemaRes = validateRecord({
    application_id: 'APP-1',
    role: 'admin',
    status: 'archived',
    submitted_date: 'Submitted Date 1',
    reviewer_role: 'guest',
  })
  const t05Pass =
    !invalidSchemaRes.valid &&
    invalidSchemaRes.errors.includes('invalid_application_id_format') &&
    invalidSchemaRes.errors.includes('invalid_role') &&
    invalidSchemaRes.errors.includes('invalid_status') &&
    invalidSchemaRes.errors.includes('invalid_reviewer_role')

  // T06: Valid recruiter transitions
  const validTransitions = [
    attemptTransition({ status: 'open' }, 'recruiter', 'pending'),
    attemptTransition({ status: 'pending' }, 'recruiter', 'open'),
    attemptTransition({ status: 'open' }, 'recruiter', 'closed'),
    attemptTransition({ status: 'pending' }, 'recruiter', 'closed'),
    attemptTransition({ status: 'pending' }, 'recruiter', 'pending'),
  ]
  const t06Pass = validTransitions.every((r) => r.ok)

  return [
    {
      test_id: 'T01',
      test_case: 'Normal input (24 supplied records)',
      expected:
        'All 24 records pass schema; placeholder dates preserved and flagged',
      observed: `${validCount}/${sourceRecords.length} valid; ${errorCount} errors; ${placeholderDateCount} placeholder dates preserved & flagged`,
      pass_fail: t01Pass ? 'PASS' : 'FAIL',
      evidence: 'data/mock-input.json & data/practice-data-original.csv',
    },
    {
      test_id: 'T02',
      test_case: 'Missing or empty input',
      expected:
        'Reject record and list missing required fields (role, status, submitted_date, reviewer_role)',
      observed: `Rejected with: ${missingRes.errors.join(', ')}`,
      pass_fail: t02Pass ? 'PASS' : 'FAIL',
      evidence: 'validateRecord({ application_id: "APPLICATION-9999" })',
    },
    {
      test_id: 'T03',
      test_case: 'Permission constraint: viewer attempts pending -> closed',
      expected: 'Deny transition; viewer is read-only',
      observed: viewerAttempt.message,
      pass_fail: t03Pass ? 'PASS' : 'FAIL',
      evidence: 'attemptTransition(pending, "viewer", "closed")',
    },
    {
      test_id: 'T04',
      test_case: 'Terminal state constraint: recruiter attempts closed -> open',
      expected: 'Deny transition; closed is terminal',
      observed: closedAttempt.message,
      pass_fail: t04Pass ? 'PASS' : 'FAIL',
      evidence: 'attemptTransition(closed, "recruiter", "open")',
    },
    {
      test_id: 'T05',
      test_case: 'Schema constraint: invalid ID, role, status, reviewer_role',
      expected: 'Reject malformed ID and unknown enum values',
      observed: `Rejected with: ${invalidSchemaRes.errors.join(', ')}`,
      pass_fail: t05Pass ? 'PASS' : 'FAIL',
      evidence: 'validateRecord(invalidPayload)',
    },
    {
      test_id: 'T06',
      test_case: 'Valid recruiter transitions & idempotency',
      expected:
        'Accept open->pending, pending->open, open->closed, pending->closed, pending->pending',
      observed: validTransitions.map((t) => t.message).join(' | '),
      pass_fail: t06Pass ? 'PASS' : 'FAIL',
      evidence: 'attemptTransition(..., "recruiter", ...)',
    },
  ]
}
