// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { App } from './App'

afterEach(() => { cleanup(); sessionStorage.clear(); localStorage.clear() })

it('redirects unsigned visitors to the demo staff login', () => {
  render(<MemoryRouter initialEntries={['/admin']}><App /></MemoryRouter>)
  expect(screen.getByRole('heading', { name: 'Staff login' })).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'staff' } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'wrong' } })
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  expect(screen.getByRole('alert')).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'japemsi-demo' } })
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  expect(screen.getByText(/no applications yet/i)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
  expect(screen.getByRole('heading', { name: 'Staff login' })).toBeTruthy()
})