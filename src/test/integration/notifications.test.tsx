import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { notificationsApi } from '@/features/notifications/api'
import { renderApp, signInAs } from '../render-app'

const bell = () => screen.findByRole('button', { name: /^Notifications, .* unread$/ })
const unreadCount = async () => (await notificationsApi.list()).unread

describe('notifications page', () => {
  it('lists notifications and marks a single one as read', async () => {
    await signInAs('manager')
    const before = await notificationsApi.list()
    expect(before.unread).toBeGreaterThan(1)

    const { user } = await renderApp('/notifications', { as: 'manager' })
    const buttons = await screen.findAllByRole('button', { name: 'Mark as read' })
    expect(buttons).toHaveLength(before.unread)

    await user.click(buttons[0]!)
    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Mark as read' })).toHaveLength(before.unread - 1))
    expect(await unreadCount()).toBe(before.unread - 1)
  })

  it('"Mark all read" clears every unread item and disables itself', async () => {
    const { user } = await renderApp('/notifications', { as: 'manager' })
    const markAll = await screen.findByRole('button', { name: /Mark all read/ })
    await waitFor(() => expect(markAll).toBeEnabled())
    await user.click(markAll)

    await waitFor(() => expect(screen.queryAllByRole('button', { name: 'Mark as read' })).toHaveLength(0))
    expect(markAll).toBeDisabled()
    expect(await unreadCount()).toBe(0)
  })

  it('filters to unread and shows an empty state once everything is read', async () => {
    const { user } = await renderApp('/notifications', { as: 'manager' })
    await user.click(await screen.findByRole('radio', { name: 'Unread' }))
    const unread = (await screen.findAllByRole('button', { name: 'Mark as read' })).length
    expect(unread).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: /Mark all read/ }))
    expect(await screen.findByText('No unread notifications.')).toBeInTheDocument()

    await user.click(screen.getByRole('radio', { name: 'All' }))
    expect(screen.queryByText('No unread notifications.')).not.toBeInTheDocument()
    expect((await screen.findAllByText(/./)).length).toBeGreaterThan(0)
  })

  it('opens the related page and marks the item read when its link is used', async () => {
    await signInAs('manager')
    const target = (await notificationsApi.list()).data.find((n) => !n.read && n.href)!
    const unreadBefore = await unreadCount()

    const { user, router } = await renderApp('/notifications', { as: 'manager' })
    const row = (await screen.findByText(target.title)).closest('div.flex.items-start.gap-4') as HTMLElement
    await user.click(within(row).getByRole('link', { name: 'View details' }))
    await waitFor(() => expect(router.state.location.pathname).toBe(target.href!.split('?')[0]))
    await waitFor(async () => expect(await unreadCount()).toBe(unreadBefore - 1))
  })
})

describe('notification bell', () => {
  it('shows the unread count in its accessible name and badge', async () => {
    await signInAs('manager')
    const unread = await unreadCount()
    await renderApp('/', { as: 'manager' })
    const button = await screen.findByRole('button', { name: `Notifications, ${unread} unread` })
    expect(button).toHaveTextContent(unread > 9 ? '9+' : String(unread))
  })

  it('marks everything read from the popover and updates the badge', async () => {
    const { user } = await renderApp('/', { as: 'manager' })
    await user.click(await bell())
    await user.click(await screen.findByRole('button', { name: /Mark all read/ }))
    await screen.findByRole('button', { name: 'Notifications, 0 unread' })
    expect(await unreadCount()).toBe(0)
  })

  it('reads a notification and navigates when it is chosen in the popover', async () => {
    await signInAs('manager')
    const list = await notificationsApi.list()
    const target = list.data.find((n) => !n.read && n.href)!
    const { user, router } = await renderApp('/', { as: 'manager' })
    await user.click(await bell())
    await user.click(await screen.findByRole('link', { name: new RegExp(target.title.slice(0, 20)) }))
    await waitFor(() => expect(router.state.location.pathname).toBe(target.href!.split('?')[0]))
    await waitFor(async () => expect(await unreadCount()).toBe(list.unread - 1))
  })

  it('links to the full page from the popover footer', async () => {
    const { user, router } = await renderApp('/', { as: 'manager' })
    await user.click(await bell())
    await user.click(await screen.findByRole('link', { name: 'View all notifications' }))
    expect(router.state.location.pathname).toBe('/notifications')
  })
})
