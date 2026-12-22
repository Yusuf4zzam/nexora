import { route } from '../route'
import { HttpError, save } from '../utils'

export const notificationHandlers = [
  route('get', '/api/notifications', {}, ({ db }) => ({
    data: db.notifications.slice(0, 50),
    unread: db.notifications.filter((n) => !n.read).length,
  })),

  route('post', '/api/notifications/read-all', {}, ({ db }) => {
    for (const n of db.notifications) n.read = true
    save()
    return { ok: true }
  }),

  route<{ id: string }>('patch', '/api/notifications/:id/read', {}, ({ params, db }) => {
    const n = db.notifications.find((x) => x.id === params.id)
    if (!n) throw new HttpError(404, 'not_found', 'Notification was not found.')
    n.read = true
    save()
    return { data: n }
  }),
]
