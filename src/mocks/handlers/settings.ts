import { z } from 'zod'
import { generalSettingsSchema, notificationPrefsSchema } from '@/features/settings/schemas'
import { resetDb } from '../db'
import { parseBody, route } from '../route'
import { logActivity, save } from '../utils'

const flagsSchema = z.object({ forceErrors: z.boolean(), slowNetwork: z.boolean() })

export const settingsHandlers = [
  route('get', '/api/settings', {}, ({ db }) => ({ data: db.settings })),

  route('put', '/api/settings', { permission: 'settings.general' }, async ({ request, db, user }) => {
    const values = await parseBody(request, generalSettingsSchema)
    db.settings = values
    logActivity('settings_updated', user, values.storeName)
    save()
    return { data: db.settings }
  }),

  route('get', '/api/notification-prefs', {}, ({ db, user }) => ({ data: db.notificationPrefs[user.id] })),

  route('put', '/api/notification-prefs', {}, async ({ request, db, user }) => {
    const values = await parseBody(request, notificationPrefsSchema)
    db.notificationPrefs[user.id] = values
    save()
    return { data: values }
  }),

  // Demo tooling — lets reviewers exercise error and loading states on demand.
  route('get', '/api/demo/flags', { ignoreFlags: true }, ({ db }) => ({ data: db.flags })),

  route('put', '/api/demo/flags', { permission: 'settings.general', ignoreFlags: true }, async ({ request, db }) => {
    db.flags = await parseBody(request, flagsSchema)
    save()
    return { data: db.flags }
  }),

  route('post', '/api/demo/reset', { permission: 'settings.reset', ignoreFlags: true }, () => {
    resetDb(true)
    return { ok: true }
  }),
]
