// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { App } from './App'

afterEach(() => {
  cleanup()
  localStorage.clear()
  sessionStorage.clear()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

const open = (path: string) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
function fill(phone = '0600000000') {
  for (const [label, value] of Object.entries({
    CIN: 'QA987650', 'Last name': 'Example', 'First name': 'Candidate',
    'Phone number': phone, 'Email address': 'candidate@example.invalid',
  })) fireEvent.change(screen.getByLabelText(label), { target: { value } })
}
const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Submit application' }))

it.each([200, 201])('confirms the backend PENDING response (%i) without browser persistence', async status => {
  const fetch = vi.fn().mockResolvedValue(Response.json({ status: 'PENDING' }, { status }))
  vi.stubGlobal('fetch', fetch)
  const storage = vi.spyOn(Storage.prototype, 'setItem')
  open('/')
  fireEvent.click(screen.getAllByRole('link', { name: /apply now/i })[0])
  fill('')
  submit()
  expect(await screen.findByText('Application received')).toBeTruthy()
  const [path, options] = fetch.mock.calls[0]
  expect(path).toBe('/api/registrations')
  expect(options.method).toBe('POST')
  expect(JSON.parse(options.body)).toEqual({
    cin: 'QA987650', nom: 'Example', prenom: 'Candidate',
    email: 'candidate@example.invalid', num_tel: '',
  })
  expect(storage).not.toHaveBeenCalled()
})

it('disables submission while awaiting the backend', async () => {
  let finish!: (response: Response) => void
  const fetch = vi.fn(() => new Promise<Response>(resolve => { finish = resolve }))
  vi.stubGlobal('fetch', fetch)
  open('/apply')
  fill()
  submit()
  const pending = await screen.findByRole('button', { name: 'Submitting…' })
  expect((pending as HTMLButtonElement).disabled).toBe(true)
  fireEvent.click(pending)
  expect(fetch).toHaveBeenCalledTimes(1)
  expect(screen.queryByText('Application received')).toBeNull()
  finish(Response.json({ status: 'PENDING' }, { status: 201 }))
  expect(await screen.findByText('Application received')).toBeTruthy()
})

it.each([
  [409, { error: { message: 'An application conflicts with an existing CIN or email.' } }],
  [503, { error: { message: 'Registration is temporarily unavailable.' } }],
  [200, { status: 'ACCEPTED' }],
])('keeps the form after a failed or invalid response (%i)', async (status, body) => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(body, { status })))
  open('/apply')
  fill()
  submit()
  expect(await screen.findByRole('alert')).toBeTruthy()
  expect(screen.queryByText('Application received')).toBeNull()
  await waitFor(() => expect((screen.getByRole('button', { name: 'Submit application' }) as HTMLButtonElement).disabled).toBe(false))
})

it('reports network failures without falling back to demo storage', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
  open('/apply')
  fill()
  submit()
  expect((await screen.findByRole('alert')).textContent).toMatch(/Unable to reach/)
  expect(localStorage.length).toBe(0)
})

it('maps backend field errors to the form', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({
    error: { message: 'Check the submitted fields.', fields: [{ field: 'cin', message: 'Check CIN.' }] },
  }, { status: 400 })))
  open('/apply')
  fill()
  submit()
  expect(await screen.findByText('Check CIN.')).toBeTruthy()
})

it('validates required fields before sending', async () => {
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  open('/apply')
  submit()
  expect(await screen.findByText('CIN is required.')).toBeTruthy()
  expect(fetch).not.toHaveBeenCalled()
})

it('shows the disabled registration state', () => {
  vi.stubEnv('VITE_REGISTRATION_ENABLED', 'false')
  open('/apply')
  expect(screen.getByRole('status').textContent).toMatch(/unavailable/)
})
