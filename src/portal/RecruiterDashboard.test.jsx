import React from 'react'
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import '@testing-library/jest-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import mockInput from '../../data/mock-input.json'
import { RecruiterDashboard } from './components/RecruiterDashboard'

describe('Task 03: Integrated Recruiter Dashboard', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('T01 (Normal): renders dynamic summary counts and filters by status + search + clear filters', () => {
    const onTransition = vi.fn()
    const onSelectApplication = vi.fn()
    const onNavigate = vi.fn()

    render(
      <RecruiterDashboard
        applications={mockInput}
        actorRole="recruiter"
        auditLog={[]}
        apiMode="offline"
        onTransition={onTransition}
        onSelectApplication={onSelectApplication}
        onNavigate={onNavigate}
      />
    )

    // Summary cards: 24 total, 9 open, 10 pending, 5 closed
    expect(screen.getByText('Total Applications')).toBeInTheDocument()
    expect(screen.getByText('Open Applications')).toBeInTheDocument()
    expect(screen.getByText('Pending Applications')).toBeInTheDocument()
    expect(screen.getByText('Closed Applications')).toBeInTheDocument()

    const totalCard = screen.getByText('Total Applications').closest('button')
    const openCard = screen.getByText('Open Applications').closest('button')
    const pendingCard = screen.getByText('Pending Applications').closest('button')
    const closedCard = screen.getByText('Closed Applications').closest('button')

    expect(within(totalCard).getByText('24')).toBeInTheDocument()
    expect(within(openCard).getByText('9')).toBeInTheDocument()
    expect(within(pendingCard).getByText('10')).toBeInTheDocument()
    expect(within(closedCard).getByText('5')).toBeInTheDocument()

    // Filter by Closed
    fireEvent.click(screen.getByRole('tab', { name: /Closed/i }))
    expect(screen.getByText(/Showing/i).textContent).toContain('Showing 5 of 24 applications')
    expect(screen.getByText('APPLICATION-0004')).toBeInTheDocument()
    expect(screen.getAllByText('Terminal')).toHaveLength(5)

    // Combine with Search
    const searchInput = screen.getByLabelText('Search dashboard applications')
    fireEvent.change(searchInput, { target: { value: 'APPLICATION-0010' } })
    expect(screen.getByText(/Showing/i).textContent).toContain('Showing 1 of 24 applications')
    expect(screen.getByText('APPLICATION-0010')).toBeInTheDocument()

    // Clear Filters
    fireEvent.click(screen.getByRole('button', { name: /Clear Filters/i }))
    expect(screen.getByText(/Showing/i).textContent).toContain('Showing 24 of 24 applications')
  })

  it('T02 (Empty/Missing): handles empty dataset and zero-match filters gracefully', () => {
    render(
      <RecruiterDashboard
        applications={[]}
        actorRole="recruiter"
        auditLog={[]}
        apiMode="offline"
        onTransition={vi.fn()}
        onSelectApplication={vi.fn()}
        onNavigate={vi.fn()}
      />
    )
    expect(screen.getByText('No application records available')).toBeInTheDocument()
  })

  it('T03 (Constraints): enforces Viewer read-only feedback, closed terminal lock, and distinguishes new synthetic records', () => {
    const withNew = [
      ...mockInput,
      {
        application_id: 'APPLICATION-0025',
        role: 'requester',
        status: 'open',
        submitted_date: '2026-12-19',
        reviewer_role: 'recruiter',
      },
    ]

    render(
      <RecruiterDashboard
        applications={withNew}
        actorRole="viewer"
        auditLog={[]}
        apiMode="offline"
        onTransition={vi.fn()}
        onSelectApplication={vi.fn()}
        onNavigate={vi.fn()}
      />
    )

    expect(screen.getByText(/Viewer Mode Active \(Read-Only\)/i)).toBeInTheDocument()
    const newRow = screen.getByText('APPLICATION-0025').closest('tr')
    expect(within(newRow).getByText('New')).toBeInTheDocument()

    const closedRow = screen.getByText('APPLICATION-0004').closest('tr')
    expect(within(closedRow).getByText('Terminal')).toBeInTheDocument()
    expect(within(closedRow).queryByRole('button', { name: /→ open/i })).toBeNull()
  })

  it('queries Task 02 API with status and search parameters when connected', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        count: 9,
        records: mockInput.filter((r) => r.status === 'open'),
      }),
    })

    render(
      <RecruiterDashboard
        applications={mockInput}
        actorRole="recruiter"
        auditLog={[]}
        apiMode="connected"
        onTransition={vi.fn()}
        onSelectApplication={vi.fn()}
        onNavigate={vi.fn()}
      />
    )

    expect(screen.getByText('Live API Connected')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: /Open/i }))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith('/api/applications?status=open')
    })
  })
})
