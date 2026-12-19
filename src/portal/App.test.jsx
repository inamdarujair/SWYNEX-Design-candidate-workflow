import React from 'react'
import { render, screen, fireEvent, within } from '@testing-library/react'
import '@testing-library/jest-dom'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import App from '../App'

describe('Recruitment Portal UI & End-to-End Workflows', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline in test'))
  })

  it('renders Recruiter Dashboard with 24 supplied applications and executes recruiter transition', () => {
    render(<App />)
    expect(screen.getByText('Recruiter Review Dashboard')).toBeInTheDocument()
    const totalCard = screen.getByText('Total Applications').closest('button')
    expect(within(totalCard).getByText('24')).toBeInTheDocument()

    // APPLICATION-0001 starts as pending; click -> open
    const row = screen.getByText('APPLICATION-0001').closest('tr')
    expect(row).not.toBeNull()
    const openBtn = within(row).getByRole('button', { name: '→ open' })
    fireEvent.click(openBtn)

    // Toast and audit log should reflect ACCEPTED
    expect(screen.getByText(/APPLICATION-0001: ACCEPTED: pending->open/i)).toBeInTheDocument()
    expect(screen.getByText('ACCEPTED')).toBeInTheDocument()
  })

  it('enforces Viewer read-only permissions and denies transitions', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /Viewer/i }))
    expect(screen.getByText(/Viewer Mode Active \(Read-Only\)/i)).toBeInTheDocument()

    const row = screen.getByText('APPLICATION-0001').closest('tr')
    const closeBtn = within(row).getByRole('button', { name: '→ closed' })
    fireEvent.click(closeBtn)

    expect(
      screen.getByText(/APPLICATION-0001: DENIED: only recruiter can change status/i)
    ).toBeInTheDocument()
    expect(screen.getByText('DENIED')).toBeInTheDocument()
  })

  it('allows submitting a new valid synthetic application in Candidate Portal', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /Candidate Portal/i }))
    expect(screen.getByText('Candidate Workflow Portal')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Submit Application/i }))
    expect(
      screen.getByText(/Submitted APPLICATION-0025/i)
    ).toBeInTheDocument()
  })

  it('supports search, filtering, and opening Application Detail for a closed terminal record', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /^Applications$/i }))
    expect(screen.getByText('Applications Directory')).toBeInTheDocument()

    const searchInput = screen.getByLabelText('Search applications')
    fireEvent.change(searchInput, { target: { value: 'APPLICATION-0004' } })

    const appLink = screen.getByRole('button', { name: /APPLICATION-0004/i })
    fireEvent.click(appLink)

    expect(screen.getByText(/Application Detail & Workflow State Inspection/i)).toBeInTheDocument()
    expect(screen.getByText('Terminal State Reached')).toBeInTheDocument()
  })

  it('displays all 6 validation cases as PASS in Validation & Schema view', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /Validation & Schema/i }))
    expect(screen.getByText('Validation Suite & JSON Schema')).toBeInTheDocument()
    expect(screen.getByText(/Re-run Validation Suite \(6\/6 PASS\)/i)).toBeInTheDocument()
  })
})
