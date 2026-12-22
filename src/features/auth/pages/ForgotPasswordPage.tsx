import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Loader2, MailCheck } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { FormField } from '@/components/shared/FormField'
import { fieldAria } from '@/components/shared/field-aria'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { getErrorMessage } from '@/lib/errors'
import { AuthLayout } from '../components/AuthLayout'
import { useForgotPassword } from '../hooks'
import { forgotPasswordSchema, type ForgotPasswordValues } from '../schemas'

export function ForgotPasswordPage() {
  const { t } = useTranslation()
  const forgot = useForgotPassword()
  const { register, handleSubmit, getValues, formState: { errors } } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })

  const back = (
    <Link to="/login" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline">
      <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" /> {t('auth.backToLogin')}
    </Link>
  )

  if (forgot.isSuccess) {
    return (
      <AuthLayout>
        <div className="text-center" role="status">
          <div className="mx-auto mb-5 grid size-14 place-items-center rounded-full bg-success-soft text-success">
            <MailCheck className="size-6" aria-hidden="true" />
          </div>
          <h2 className="text-2xl font-semibold tracking-tight">{t('auth.checkEmailTitle')}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{t('auth.checkEmailBody', { email: getValues('email') })}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t('auth.demoNoEmail')}</p>
          <div className="mt-8">{back}</div>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      <div className="space-y-1.5">
        <h2 className="text-2xl font-semibold tracking-tight">{t('auth.forgotTitle')}</h2>
        <p className="text-sm text-muted-foreground">{t('auth.forgotSubtitle')}</p>
      </div>
      <form onSubmit={handleSubmit((v) => forgot.mutate(v))} noValidate className="mt-8 space-y-5">
        {forgot.isError && (
          <div role="alert" className="rounded-lg border border-destructive/30 bg-danger-soft px-3.5 py-2.5 text-sm text-destructive">
            {getErrorMessage(forgot.error, t)}
          </div>
        )}
        <FormField id="email" label={t('auth.email')} error={errors.email}>
          <Input {...fieldAria('email', errors.email)} type="email" autoComplete="email" dir="ltr" className="text-start" placeholder="name@company.com" {...register('email')} />
        </FormField>
        <Button type="submit" className="w-full" size="lg" disabled={forgot.isPending}>
          {forgot.isPending && <Loader2 className="animate-spin" />}
          {forgot.isPending ? t('auth.sending') : t('auth.sendReset')}
        </Button>
      </form>
      <div className="mt-6 text-center">{back}</div>
    </AuthLayout>
  )
}
