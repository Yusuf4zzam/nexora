import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { ErrorState } from '@/components/shared/ErrorState'
import { FormField } from '@/components/shared/FormField'
import { fieldAria } from '@/components/shared/field-aria'
import { Panel } from '@/components/shared/Panel'
import { UnsavedChangesDialog } from '@/components/shared/UnsavedChangesDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { usePermission } from '@/hooks/use-permission'
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes'
import { applyServerErrors } from '@/lib/forms'
import { toast } from 'sonner'
import { CURRENCIES, TIMEZONES, generalSettingsSchema, type GeneralSettingsValues } from '../schemas'
import { useDemoFlags, useResetDemo, useStoreSettings, useUpdateDemoFlags, useUpdateSettings } from '../queries'

function StoreForm({ initial }: { initial: GeneralSettingsValues }) {
  const { t } = useTranslation()
  const update = useUpdateSettings()
  const { register, handleSubmit, control, reset, setError, formState: { errors, isDirty } } = useForm<GeneralSettingsValues>({
    resolver: zodResolver(generalSettingsSchema),
    defaultValues: initial,
  })
  const { blocker } = useUnsavedChanges(isDirty)

  const onSubmit = handleSubmit(async (values) => {
    try {
      const saved = await update.mutateAsync(values)
      reset(saved)
      toast.success(t('settings.general.saved'))
    } catch (err) {
      applyServerErrors(err, setError)
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate aria-label={t('settings.general.title')}>
      <Panel title={t('settings.general.title')} description={t('settings.general.description')}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField id="storeName" label={t('settings.general.storeName')} error={errors.storeName} required className="sm:col-span-2">
            <Input {...fieldAria('storeName', errors.storeName)} {...register('storeName')} />
          </FormField>
          <FormField id="supportEmail" label={t('settings.general.supportEmail')} error={errors.supportEmail} required className="sm:col-span-2">
            <Input {...fieldAria('supportEmail', errors.supportEmail)} type="email" dir="ltr" className="text-start" {...register('supportEmail')} />
          </FormField>
          <FormField id="currency" label={t('settings.general.currency')} error={errors.currency} hint={t('settings.general.currencyHint')}>
            <Controller control={control} name="currency" render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger {...fieldAria('currency', errors.currency, true)} className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            )} />
          </FormField>
          <FormField id="timezone" label={t('settings.general.timezone')} error={errors.timezone}>
            <Controller control={control} name="timezone" render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger {...fieldAria('timezone', errors.timezone)} className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{TIMEZONES.map((z) => <SelectItem key={z} value={z}>{z}</SelectItem>)}</SelectContent>
              </Select>
            )} />
          </FormField>
          <FormField id="lowStockThreshold" label={t('settings.general.lowStock')} error={errors.lowStockThreshold} hint={t('settings.general.lowStockHint')}>
            <Input {...fieldAria('lowStockThreshold', errors.lowStockThreshold, true)} type="number" min="0" step="1" dir="ltr" className="text-start" {...register('lowStockThreshold', { valueAsNumber: true })} />
          </FormField>
          <FormField id="taxRate" label={t('settings.general.taxRate')} error={errors.taxRate} hint={t('settings.general.taxHint')}>
            <Input {...fieldAria('taxRate', errors.taxRate, true)} type="number" min="0" max="50" step="0.1" dir="ltr" className="text-start" {...register('taxRate', { valueAsNumber: true })} />
          </FormField>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="ghost" disabled={!isDirty || update.isPending} onClick={() => reset(initial)}>{t('common.cancel')}</Button>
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

function DemoTools() {
  const { t } = useTranslation()
  const canReset = usePermission('settings.reset')
  const flags = useDemoFlags()
  const updateFlags = useUpdateDemoFlags()
  const reset = useResetDemo()
  const [confirming, setConfirming] = useState(false)

  const toggle = (key: 'forceErrors' | 'slowNetwork', value: boolean) => {
    if (!flags.data) return
    updateFlags.mutate({ ...flags.data, [key]: value })
  }

  return (
    <Panel title={t('settings.demo.title')} description={t('settings.demo.description')} className="mt-4">
      <div className="divide-y">
        {([['slowNetwork', 'slow'], ['forceErrors', 'errors']] as const).map(([key, label]) => (
          <div key={key} className="flex items-center justify-between gap-4 py-3 first:pt-0">
            <div>
              <label htmlFor={`flag-${key}`} className="text-sm font-medium">{t(`settings.demo.${label}`)}</label>
              <p className="text-xs text-muted-foreground">{t(`settings.demo.${label}Hint`)}</p>
            </div>
            <Switch id={`flag-${key}`} checked={flags.data?.[key] ?? false} disabled={!flags.data || updateFlags.isPending} onCheckedChange={(v) => toggle(key, v)} />
          </div>
        ))}
        <div className="flex items-center justify-between gap-4 pt-3">
          <div>
            <p className="text-sm font-medium">{t('settings.demo.reset')}</p>
            <p className="text-xs text-muted-foreground">{canReset ? t('settings.demo.resetHint') : t('settings.demo.resetOwnerOnly')}</p>
          </div>
          <Button variant="outline" size="sm" disabled={!canReset || reset.isPending} onClick={() => setConfirming(true)}><RotateCcw /> {t('settings.demo.resetButton')}</Button>
        </div>
      </div>
      <ConfirmDialog
        open={confirming} onOpenChange={setConfirming} destructive loading={reset.isPending}
        title={t('settings.demo.confirmTitle')} description={t('settings.demo.confirmBody')} confirmLabel={t('settings.demo.resetButton')}
        onConfirm={() => reset.mutate(undefined, { onSuccess: () => toast.success(t('settings.demo.done')), onSettled: () => setConfirming(false) })}
      />
    </Panel>
  )
}

export function GeneralSettings() {
  const { data, error, refetch } = useStoreSettings()

  if (error && !data) return <ErrorState error={error} onRetry={() => void refetch()} />
  return (
    <>
      {data ? <StoreForm key={JSON.stringify(data)} initial={data} /> : <Skeleton className="h-96 rounded-xl" />}
      <DemoTools />
    </>
  )
}
