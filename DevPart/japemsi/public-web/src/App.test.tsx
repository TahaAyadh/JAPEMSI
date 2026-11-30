// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { App } from './App'

afterEach(() => {
  cleanup()
  localStorage.clear()
  sessionStorage.clear()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

const open = (path: string) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
const fill = (values: Record<string, string>) => {
  for (const [label, value] of Object.entries(values)) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } })
  }
}

it.each(['Accept', 'Reject'])('submits, signs in and uses %s from the dashboard', async action => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
  open('/')
  fireEvent.click(screen.getAllByRole('link', { name: /apply now/i })[0])
  fill({
    'EMSI student ID': 'TEST01', 'Family name': 'Example', 'First name': 'Student',
    Telephone: '0600000000', 'Email address': 'student@example.com',
  })
  fireEvent.click(screen.getByRole('button', { name: 'Submit application' }))
  expect(await screen.findByText('Application received')).toBeTruthy()
  fireEvent.click(screen.getByRole('link', { name: 'Staff login' }))
  fill({ Username: 'staff', Password: 'japemsi-demo' })
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  expect(screen.getByRole('heading', { name: 'Application dashboard' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: action }))
  expect(confirm).toHaveBeenCalled()
  expect(screen.getByText(action === 'Accept' ? 'Application accepted.' : 'Application rejected.')).toBeTruthy()
  expect(screen.queryByRole('button', { name: action })).toBeNull()
  cleanup()
  open('/admin/applications')
  expect(screen.queryByRole('button', { name: action })).toBeNull()
  expect(screen.getByRole('heading', { name: 'Student Example' })).toBeTruthy()
})

it('validates required fields', async () => {
  open('/apply')
  fireEvent.click(screen.getByRole('button', { name: 'Submit application' }))
  expect(await screen.findByText('Student ID is required.')).toBeTruthy()
})

it('shows the disabled application state', () => {
  vi.stubEnv('VITE_REGISTRATION_ENABLED', 'false')
  open('/apply')
  expect(screen.getByRole('status').textContent).toMatch(/unavailable/)
})