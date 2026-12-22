import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DEMO_PASSWORD } from '@/features/auth/demo-accounts'
import { useAuthStore } from '@/stores/auth-store'
import { renderApp } from '../render-app'

describe('authentication', () => {
  it('redirects signed-out visitors from a protected route to the login page', async () => {
    const { router } = await renderApp('/orders')
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
  })

  it('shows required-field errors when submitting an empty form', async () => {
    const { user } = await renderApp('/login')
    await user.click(await screen.findByRole('button', { name: 'Sign in' }))
    expect(await screen.findAllByText('This field is required.')).toHaveLength(2)
  })

  it('validates the email format', async () => {
    const { user } = await renderApp('/login')
    await user.type(await screen.findByLabelText('Email'), 'not-an-email')
    await user.type(screen.getByLabelText('Password'), 'whatever')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByText(/valid email/i)).toBeInTheDocument()
  })

  it('rejects wrong credentials with a clear message and stays signed out', async () => {
    const { user, router } = await renderApp('/login')
    await user.type(await screen.findByLabelText('Email'), 'owner@nexora.demo')
    await user.type(screen.getByLabelText('Password'), 'wrong-password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByText(/Incorrect email or password/)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    expect(useAuthStore.getState().token).toBeNull()
  })

  it('signs in with valid credentials and lands on the dashboard', async () => {
    const { user, router } = await renderApp('/login')
    await user.type(await screen.findByLabelText('Email'), 'owner@nexora.demo')
    await user.type(screen.getByLabelText('Password'), DEMO_PASSWORD)
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('heading', { name: 'Dashboard', level: 1 })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
    expect(useAuthStore.getState().user?.role).toBe('owner')
  })

  it('fills the form from a demo-account shortcut', async () => {
    const { user } = await renderApp('/login')
    const staff = await screen.findByRole('button', { name: /Staff/ })
    await user.click(staff)
    expect(screen.getByLabelText('Email')).toHaveValue('staff@nexora.demo')
  })

  it('refuses invited members who have not activated their account', async () => {
    const { user } = await renderApp('/login')
    await user.type(await screen.findByLabelText('Email'), 'youssef@nexora.demo')
    await user.type(screen.getByLabelText('Password'), DEMO_PASSWORD)
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByText(/invitation hasn't been accepted/i)).toBeInTheDocument()
    expect(useAuthStore.getState().token).toBeNull()
  })

  it('restores a persisted session after a reload', async () => {
    await renderApp('/orders', { as: 'manager' })
    expect(await screen.findByRole('heading', { name: 'Orders', level: 1 })).toBeInTheDocument()
  })

  it('drops a stale or revoked token and sends the user back to login', async () => {
    useAuthStore.getState().setSession('tok_revoked', {
      id: 'u_x', name: 'Ghost', email: 'ghost@nexora.demo', role: 'owner', status: 'active', createdAt: new Date().toISOString(),
      language: 'en', phone: null, jobTitle: null, notifications: {} as never, lastActiveAt: null,
    } as never)
    await renderApp('/orders')
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
    await waitFor(() => expect(useAuthStore.getState().token).toBeNull())
  })

  it('bounces signed-in users away from the login page', async () => {
    const { router } = await renderApp('/login', { as: 'owner' })
    expect(await screen.findByRole('heading', { name: 'Dashboard', level: 1 })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
  })

  it('signs out from the account menu', async () => {
    const { user } = await renderApp('/', { as: 'owner' })
    await user.click(await screen.findByRole('button', { name: 'Account menu' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Sign out' }))
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
    expect(useAuthStore.getState().token).toBeNull()
  })

  it('confirms a password reset request without revealing whether the account exists', async () => {
    const { user } = await renderApp('/forgot-password')
    await user.type(await screen.findByLabelText('Email'), 'nobody@example.com')
    await user.click(screen.getByRole('button', { name: 'Send reset link' }))
    const heading = await screen.findByRole('heading', { name: 'Check your inbox' })
    expect(within(heading.parentElement as HTMLElement).getByText(/If an account exists/)).toBeInTheDocument()
  })
})

describe('return-to navigation', () => {
  it('sends users back to the page they originally asked for after signing in', async () => {
    const { user, router } = await renderApp('/orders')
    await user.type(await screen.findByLabelText('Email'), 'manager@nexora.demo')
    await user.type(screen.getByLabelText('Password'), DEMO_PASSWORD)
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('heading', { name: 'Orders', level: 1 })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/orders')
  })
})
