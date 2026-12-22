import { z } from 'zod'
import { assignableRoles, canManageMember } from '@/domain/permissions'
import { inviteSchema } from '@/features/team/schemas'
import type { User } from '@/types/domain'
import { newId } from '../db'
import { created, parseBody, route } from '../route'
import { HttpError, logActivity, save } from '../utils'

const patchSchema = z.object({
  role: z.enum(['owner', 'admin', 'manager', 'staff']).optional(),
  status: z.enum(['active', 'suspended']).optional(),
})

function findMember(users: User[], id: string) {
  const member = users.find((u) => u.id === id)
  if (!member) throw new HttpError(404, 'not_found', 'Team member was not found.')
  return member
}

const forbidden = () => new HttpError(403, 'forbidden', 'You cannot manage a member with an equal or higher role.')

export const teamHandlers = [
  route('get', '/api/team', { permission: 'team.view' }, ({ db }) => ({ data: db.users })),

  route('post', '/api/team/invite', { permission: 'team.manage' }, async ({ request, db, user }) => {
    const values = await parseBody(request, inviteSchema)
    if (!assignableRoles(user.role).includes(values.role)) throw forbidden()
    if (db.users.some((u) => u.email.toLowerCase() === values.email.toLowerCase())) {
      throw new HttpError(409, 'conflict', 'A member with this email already exists.', { email: 'validation.emailTaken' })
    }
    const member: User = {
      id: newId('usr'), name: values.name, email: values.email, role: values.role, title: '', phone: '',
      status: 'invited', avatarHue: Math.floor(Math.random() * 360), lastActiveAt: new Date().toISOString(), createdAt: new Date().toISOString(),
    }
    db.users.push(member)
    db.passwords[member.id] = 'Nexora123!'
    db.notificationPrefs[member.id] = { orderCreated: true, orderStatus: true, lowStock: true, weeklyReport: false, productUpdates: false, channelEmail: true, channelPush: true }
    logActivity('team_invited', user, member.name, member.role)
    save()
    return created({ data: member })
  }),

  route<{ id: string }>('patch', '/api/team/:id', { permission: 'team.manage' }, async ({ params, request, db, user }) => {
    const values = await parseBody(request, patchSchema)
    const member = findMember(db.users, params.id)
    if (member.id === user.id) throw new HttpError(403, 'forbidden', 'You cannot change your own role or status.')
    if (!canManageMember(user.role, member.role)) throw forbidden()
    if (values.role) {
      if (!assignableRoles(user.role).includes(values.role)) throw forbidden()
      member.role = values.role
      logActivity('team_role_changed', user, member.name, values.role)
    }
    if (values.status) member.status = values.status
    save()
    return { data: member }
  }),

  route<{ id: string }>('delete', '/api/team/:id', { permission: 'team.manage' }, ({ params, db, user }) => {
    const member = findMember(db.users, params.id)
    if (member.id === user.id) throw new HttpError(403, 'forbidden', 'You cannot remove yourself.')
    if (!canManageMember(user.role, member.role)) throw forbidden()
    db.users = db.users.filter((u) => u.id !== member.id)
    for (const [token, s] of Object.entries(db.sessions)) if (s.userId === member.id) delete db.sessions[token]
    logActivity('team_removed', user, member.name)
    save()
    return undefined
  }),
]
