import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { FormField } from '@/components/shared/FormField'
import { fieldAria } from '@/components/shared/field-aria'
import { UserAvatar } from '@/components/shared/UserAvatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { defaultLandingPath } from '@/domain/permissions'
import { isApiError } from '@/lib/api-client'
import { getErrorMessage } from '@/lib/errors'
import { cn } from '@/lib/utils'
import { AuthLayout } from '../components/AuthLayout'
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '../demo-accounts'
import { useLogin } from '../hooks'
import { loginSchema, type LoginValues } from '../schemas'

export function LoginPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const login = useLogin()
  const [showPassword, setShowPassword] = useState(false)
  const from = (location.state as { from?: string } | null)?.from

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const onSubmit = (values: LoginValues) =>
    login.mutate(values, {
      onSuccess: ({ user }) => { void navigate(from && from !== '/login' ? from : defaultLandingPath(user.role), { replace: true }) },
    })

  const fillDemo = (email: string) => {
    setValue('email', email, { shouldValidate: true })
    setValue('password', DEMO_PASSWORD, { shouldValidate: true })
  }

  return (
    <AuthLayout>
      <div className="space-y-1.5">
        <h2 className="text-2xl font-semibold tracking-tight">{t('auth.loginTitle')}</h2>
        <p className="text-sm text-muted-foreground">{t('auth.loginSubtitle')}</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 space-y-5" aria-label={t('auth.loginTitle')}>
        {login.isError && (
          <div role="alert" className="rounded-lg border border-destructive/30 bg-danger-soft px-3.5 py-2.5 text-sm text-destructive">
            {isApiError(login.error) && login.error.code === 'invalid_credentials' ? t('auth.invalidCredentials') : getErrorMessage(login.error, t)}
          </div>
        )}

        <FormField id="email" label={t('auth.email')} error={errors.email}>
          <Input {...fieldAria('email', errors.email)} type="email" autoComplete="email" inputMode="email" dir="ltr" className="text-start" placeholder="name@company.com" {...register('email')} />
        </FormField>

        <FormField id="password" label={t('auth.password')} error={errors.password}>
          {/* dir="ltr" matches the input itself, so the toggle and its padding always sit on the right, also in Arabic. */}
          <div className="relative" dir="ltr">
            <Input {...fieldAria('password', errors.password)} type={showPassword ? 'text' : 'password'} autoComplete="current-password" dir="ltr" className="pe-10 text-start" placeholder={t('auth.passwordPlaceholder')} {...register('password')} />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
              aria-pressed={showPassword}
              className="absolute end-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </FormField>

        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-sm font-medium text-primary underline-offset-4 hover:underline">{t('auth.forgotPassword')}</Link>
        </div>

        <Button type="submit" className="w-full" size="lg" disabled={login.isPending}>
          {login.isPending && <Loader2 className="animate-spin" />}
          {login.isPending ? t('auth.signingIn') : t('auth.signIn')}
        </Button>
      </form>

      <section className="mt-8 rounded-xl border bg-muted/40 p-4" aria-labelledby="demo-heading">
        <h3 id="demo-heading" className="text-sm font-semibold">{t('auth.demoTitle')}</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">{t('auth.demoHint', { password: DEMO_PASSWORD })}</p>
        <ul className="mt-3 grid grid-cols-2 gap-2">
          {DEMO_ACCOUNTS.map((account) => (
            <li key={account.role}>
              <button
                type="button"
                onClick={() => fillDemo(account.email)}
                className={cn('flex w-full items-center gap-2.5 rounded-lg border bg-card px-3 py-2 text-start text-sm outline-none transition-colors hover:border-primary/50 hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring')}
              >
                <UserAvatar name={t(`team.roles.${account.role}`)} hue={{ owner: 185, admin: 265, manager: 20, staff: 140 }[account.role]} className="size-7" />
                <span className="min-w-0">
                  <span className="block font-medium leading-tight">{t(`team.roles.${account.role}`)}</span>
                  <span className="block truncate text-[11px] text-muted-foreground" dir="ltr">{account.email}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </AuthLayout>
  )
}
