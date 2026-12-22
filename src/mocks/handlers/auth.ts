import { changePasswordSchema, forgotPasswordSchema, loginSchema, profileSchema } from '@/features/auth/schemas'
import type { LoginResponse } from '@/types/api'
import { newId } from '../db'
import { parseBody, publicRoute, route } from '../route'
import { HttpError, bearerToken, save } from '../utils'

const SESSION_TTL = 1000 * 60 * 60 * 24 * 7

export const authHandlers = [
  publicRoute('post', '/api/auth/login', async ({ request, db }) => {
    const { email, password } = await parseBody(request, loginSchema)
    const user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase())
    if (!user || db.passwords[user.id] !== password) {
      throw new HttpError(401, 'invalid_credentials', 'Incorrect email or password.')
    }
    if (user.status === 'suspended') throw new HttpError(403, 'account_suspended', 'This account has been suspended.')
    if (user.status === 'invited') throw new HttpError(403, 'invite_pending', 'This invitation has not been accepted yet.')
    const token = newId('tok')
    db.sessions[token] = { userId: user.id, expiresAt: Date.now() + SESSION_TTL }
    user.lastActiveAt = new Date().toISOString()
    save()
    const body: LoginResponse = { token, user }
    return body
  }),

  publicRoute('post', '/api/auth/forgot-password', async ({ request }) => {
    await parseBody(request, forgotPasswordSchema)
    // Always succeeds so the endpoint cannot be used to discover registered emails.
    return { ok: true }
  }),

  route('post', '/api/auth/logout', { ignoreFlags: true }, ({ request, db }) => {
    const token = bearerToken(request)
    if (token) delete db.sessions[token]
    save()
    return { ok: true }
  }),

  route('get', '/api/auth/me', { ignoreFlags: true }, ({ user }) => ({ user })),

  route('patch', '/api/me', {}, async ({ request, user }) => {
    const values = await parseBody(request, profileSchema)
    Object.assign(user, values)
    save()
    return { user }
  }),

  route('post', '/api/me/password', {}, async ({ request, user, db }) => {
    const values = await parseBody(request, changePasswordSchema)
    if (db.passwords[user.id] !== values.currentPassword) {
      throw new HttpError(422, 'validation_error', 'Some fields are invalid.', { currentPassword: 'validation.passwordWrong' })
    }
    db.passwords[user.id] = values.newPassword
    save()
    return { ok: true }
  }),
]

