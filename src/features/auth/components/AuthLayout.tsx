import { BarChart3, Boxes, ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { Logo } from '@/components/shared/Logo'

function PreviewCard() {
  const { t } = useTranslation()
  const points = [18, 26, 22, 34, 30, 44, 40, 56, 50, 64, 60, 78]
  const max = 80
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${(i / (points.length - 1)) * 240},${70 - (p / max) * 62}`).join(' ')
  return (
    <div className="relative w-full max-w-sm rounded-2xl border border-white/15 bg-white/10 p-5 shadow-2xl backdrop-blur-md" aria-hidden="true">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-white/70">{t('auth.preview.revenue')}</span>
        <span className="rounded-full bg-emerald-300/20 px-2 py-0.5 text-[11px] font-medium text-emerald-100">+18.2%</span>
      </div>
      <p className="mt-1 text-3xl font-semibold tracking-tight text-white tabular" dir="ltr">$84,260</p>
      <svg viewBox="0 0 240 76" className="mt-4 h-20 w-full" preserveAspectRatio="none">
        <defs>
          <linearGradient id="auth-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="white" stopOpacity="0.35" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${path} L240,76 L0,76 Z`} fill="url(#auth-fill)" />
        <path d={path} fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div className="mt-4 grid grid-cols-3 gap-3 border-t border-white/10 pt-4">
        {[['1,284', t('auth.preview.orders')], ['342', t('auth.preview.customers')], ['3.1%', t('auth.preview.conversion')]].map(([v, l]) => (
          <div key={l}>
            <p className="text-base font-semibold text-white tabular" dir="ltr">{v}</p>
            <p className="text-[11px] text-white/60">{l}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

export function AuthLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const features = [
    { icon: BarChart3, text: t('auth.features.analytics') },
    { icon: Boxes, text: t('auth.features.inventory') },
    { icon: ShieldCheck, text: t('auth.features.roles') },
  ]
  return (
    <div className="grid grid-cols-1 min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[oklch(0.3_0.07_190)] p-10 text-white lg:flex xl:p-14">
        <div aria-hidden="true" className="absolute -end-24 -top-24 size-96 rounded-full bg-[oklch(0.6_0.13_185)] opacity-30 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-32 -start-16 size-96 rounded-full bg-[oklch(0.5_0.15_275)] opacity-30 blur-3xl" />
        <Logo className="relative [&_span:last-child]:text-white" />
        <div className="relative space-y-8">
          <div className="space-y-3">
            <h1 className="max-w-md text-4xl font-semibold leading-tight tracking-tight xl:text-[2.6rem]">{t('auth.tagline')}</h1>
            <p className="max-w-md text-base text-white/70">{t('auth.taglineSub')}</p>
          </div>
          <PreviewCard />
          <ul className="space-y-3">
            {features.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-white/80">
                <span className="grid size-8 place-items-center rounded-lg bg-white/10"><Icon className="size-4" aria-hidden="true" /></span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-white/50">{t('auth.demoFootnote')}</p>
      </div>

      <div className="flex min-h-dvh flex-col">
        <div className="flex items-center justify-between p-4 sm:p-6">
          <Logo className="lg:invisible" />
          <div className="flex items-center gap-1">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>
        <main className="flex flex-1 items-center justify-center px-4 pb-12 sm:px-6">
          <div className="w-full max-w-[26rem]">{children}</div>
        </main>
      </div>
    </div>
  )
}
