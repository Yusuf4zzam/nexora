import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { FormField } from '@/components/shared/FormField'
import { fieldAria } from '@/components/shared/field-aria'
import { Panel } from '@/components/shared/Panel'
import { UnsavedChangesDialog } from '@/components/shared/UnsavedChangesDialog'
import { RoleBadge } from '@/components/shared/StatusBadges'
import { UserAvatar } from '@/components/shared/UserAvatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useChangePassword, useUpdateProfile } from '@/features/auth/hooks'
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes'
import { changePasswordSchema, profileSchema, type ChangePasswordValues, type ProfileValues } from '@/features/auth/schemas'
import { applyServerErrors } from '@/lib/forms'
import { useAuthStore } from '@/stores/auth-store'

function ProfileForm() {
  const { t } = useTranslation()
  const user = useAuthStore((s) => s.user)!
  const update = useUpdateProfile()
  const { register, handleSubmit, reset, setError, formState: { errors, isDirty } } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user.name, title: user.title, phone: user.phone },
  })
  const { blocker } = useUnsavedChanges(isDirty)

  const onSubmit = handleSubmit(async (values) => {
    try {
      const { user: saved } = await update.mutateAsync(values)
      reset({ name: saved.name, title: saved.title, phone: saved.phone })
      toast.success(t('settings.profile.saved'))
    } catch (err) {
      applyServerErrors(err, setError)
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate aria-label={t('settings.profile.title')}>
      <Panel title={t('settings.profile.title')} description={t('settings.profile.description')}>
        <div className="mb-6 flex items-center gap-4">
          <UserAvatar name={user.name} hue={user.avatarHue} className="size-14 text-lg" />
          <div>
            <p className="font-medium">{user.name}</p>
            <p className="mb-1.5 text-sm text-muted-foreground" dir="ltr">{user.email}</p>
            <RoleBadge role={user.role} />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField id="profile-name" label={t('settings.profile.name')} error={errors.name} required>
            <Input {...fieldAria('profile-name', errors.name)} autoComplete="name" {...register('name')} />
          </FormField>
          <FormField id="profile-title" label={t('settings.profile.jobTitle')} error={errors.title}>
            <Input {...fieldAria('profile-title', errors.title)} autoComplete="organization-title" {...register('title')} />
          </FormField>
          <FormField id="profile-phone" label={t('settings.profile.phone')} error={errors.phone} className="sm:col-span-2">
            <Input {...fieldAria('profile-phone', errors.phone)} type="tel" autoComplete="tel" dir="ltr" className="text-start" {...register('phone')} />
          </FormField>
        </div>
        <div className="mt-6 flex justify-end">
          <Button type="submit" disabled={!isDirty || update.isPending}>
            {update.isPending && <Loader2 className="animate-spin" />}
            {update.isPending ? t('common.saving') : t('common.saveChanges')}
          </Button>
        </div>
      </Panel>
      <UnsavedChangesDialog blocker={blocker} />
    </form>
  )
}

function PasswordForm() {
  const { t } = useTranslation()
  const change = useChangePassword()
  const { register, handleSubmit, reset, setError, formState: { errors } } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await change.mutateAsync(values)
      reset()
      toast.success(t('settings.profile.passwordChanged'))
    } catch (err) {
      applyServerErrors(err, setError)
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate aria-label={t('settings.profile.passwordTitle')} className="mt-4">
      <Panel title={t('settings.profile.passwordTitle')} description={t('settings.profile.passwordDescription')}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField id="currentPassword" label={t('settings.profile.currentPassword')} error={errors.currentPassword} className="sm:col-span-2" required>
            <Input {...fieldAria('currentPassword', errors.currentPassword)} type="password" autoComplete="current-password" {...register('currentPassword')} />
          </FormField>
          <FormField id="newPassword" label={t('settings.profile.newPassword')} error={errors.newPassword} hint={t('settings.profile.passwordRules')} required>
            <Input {...fieldAria('newPassword', errors.newPassword, true)} type="password" autoComplete="new-password" {...register('newPassword')} />
          </FormField>
          <FormField id="confirmPassword" label={t('settings.profile.confirmPassword')} error={errors.confirmPassword} required>
            <Input {...fieldAria('confirmPassword', errors.confirmPassword)} type="password" autoComplete="new-password" {...register('confirmPassword')} />
          </FormField>
        </div>
        <div className="mt-6 flex justify-end">
          <Button type="submit" disabled={change.isPending}>
            {change.isPending && <Loader2 className="animate-spin" />}
            {change.isPending ? t('common.saving') : t('settings.profile.updatePassword')}
          </Button>
        </div>
      </Panel>
    </form>
  )
}

export function ProfileSettings() {
  return (
    <>
      <ProfileForm />
      <PasswordForm />
    </>
  )
}
