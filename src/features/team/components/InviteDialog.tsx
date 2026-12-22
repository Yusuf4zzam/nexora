import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FormField } from '@/components/shared/FormField'
import { fieldAria } from '@/components/shared/field-aria'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { assignableRoles } from '@/domain/permissions'
import { applyServerErrors } from '@/lib/forms'
import type { Role } from '@/types/domain'
import { useInviteMember } from '../queries'
import { inviteSchema, type InviteValues } from '../schemas'

export function InviteDialog({ actorRole }: { actorRole: Role }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const invite = useInviteMember()
  const roles = assignableRoles(actorRole)
  const { register, handleSubmit, control, reset, setError, formState: { errors } } = useForm<InviteValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { name: '', email: '', role: roles[roles.length - 1] ?? 'staff' },
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await invite.mutateAsync(values)
      setOpen(false)
      reset()
    } catch (err) {
      applyServerErrors(err, setError)
    }
  })

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset() }}>
      <DialogTrigger asChild><Button><UserPlus /> {t('team.invite.button')}</Button></DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('team.invite.title')}</DialogTitle>
          <DialogDescription>{t('team.invite.description')}</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate className="grid gap-4" aria-label={t('team.invite.title')}>
          <FormField id="invite-name" label={t('team.invite.name')} error={errors.name} required>
            <Input {...fieldAria('invite-name', errors.name)} autoComplete="off" {...register('name')} />
          </FormField>
          <FormField id="invite-email" label={t('auth.email')} error={errors.email} required>
            <Input {...fieldAria('invite-email', errors.email)} type="email" dir="ltr" className="text-start" autoComplete="off" {...register('email')} />
          </FormField>
          <FormField id="invite-role" label={t('team.invite.role')} error={errors.role} hint={t('team.invite.roleHint')}>
            <Controller control={control} name="role" render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger {...fieldAria('invite-role', errors.role, true)} className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{roles.map((r) => <SelectItem key={r} value={r}>{t(`team.roles.${r}`)}</SelectItem>)}</SelectContent>
              </Select>
            )} />
          </FormField>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={invite.isPending}>{t('common.cancel')}</Button>
            <Button type="submit" disabled={invite.isPending}>
              {invite.isPending && <Loader2 className="animate-spin" />}
              {invite.isPending ? t('team.invite.sending') : t('team.invite.submit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
