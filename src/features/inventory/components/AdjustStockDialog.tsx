import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FormField } from '@/components/shared/FormField'
import { fieldAria } from '@/components/shared/field-aria'
import { ProductImage } from '@/components/shared/ProductImage'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useFormatters } from '@/hooks/use-formatters'
import { applyServerErrors } from '@/lib/forms'
import { cn } from '@/lib/utils'
import type { InventoryRow } from '@/types/api'
import { ADJUSTMENT_MODES, ADJUSTMENT_REASONS, adjustStockSchema, type AdjustStockValues } from '../schemas'
import { useAdjustStock } from '../queries'

interface AdjustStockDialogProps {
  row: InventoryRow | null
  onOpenChange: (open: boolean) => void
}

/** Rendered only while open, so the form re-initialises for every variant. */
export function AdjustStockDialog({ row, onOpenChange }: AdjustStockDialogProps) {
  return (
    <Dialog open={row !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">{row && <AdjustForm row={row} onDone={() => onOpenChange(false)} />}</DialogContent>
    </Dialog>
  )
}

function AdjustForm({ row, onDone }: { row: InventoryRow; onDone: () => void }) {
  const { t } = useTranslation()
  const f = useFormatters()
  const adjust = useAdjustStock()
  const { register, handleSubmit, control, setError, formState: { errors } } = useForm<AdjustStockValues>({
    resolver: zodResolver(adjustStockSchema),
    defaultValues: { variantId: row.variantId, mode: 'add', quantity: 1, reason: 'restock', note: '' },
  })

  const mode = useWatch({ control, name: 'mode' })
  const quantity = useWatch({ control, name: 'quantity' })
  const valid = Number.isFinite(quantity)
  const next = !valid ? null : mode === 'add' ? row.stock + quantity : mode === 'remove' ? row.stock - quantity : quantity

  const onSubmit = handleSubmit(async (values) => {
    try {
      await adjust.mutateAsync(values)
      onDone()
    } catch (err) {
      applyServerErrors(err, setError)
    }
  })

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t('inventory.adjust.title')}</DialogTitle>
        <DialogDescription>{t('inventory.adjust.description')}</DialogDescription>
      </DialogHeader>

      <div className="flex items-center gap-3 rounded-xl bg-muted/50 p-3">
        <ProductImage src={row.image} className="size-11" />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{row.productName}</p>
          <p className="truncate text-xs text-muted-foreground">{row.variantName} · <span className="ltr-token">{row.sku}</span></p>
        </div>
        <div className="ms-auto text-end">
          <p className="text-xs text-muted-foreground">{t('inventory.adjust.current')}</p>
          <p className="text-lg font-semibold tabular">{f.number(row.stock)}</p>
        </div>
      </div>

      <form onSubmit={onSubmit} noValidate className="grid gap-4" aria-label={t('inventory.adjust.title')}>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">{t('inventory.adjust.action')}</legend>
          <Controller control={control} name="mode" render={({ field }) => (
            <div role="radiogroup" aria-label={t('inventory.adjust.action')} className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-0.5">
              {ADJUSTMENT_MODES.map((m) => (
                <label key={m} className={cn('cursor-pointer rounded-md px-2 py-1.5 text-center text-sm font-medium text-muted-foreground transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring', field.value === m && 'bg-card text-foreground shadow-card')}>
                  <input type="radio" className="sr-only" name="mode" value={m} checked={field.value === m} onChange={() => field.onChange(m)} />
                  {t(`inventory.adjust.modes.${m}`)}
                </label>
              ))}
            </div>
          )} />
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          <FormField id="quantity" label={t('inventory.adjust.quantity')} error={errors.quantity}>
            <Input {...fieldAria('quantity', errors.quantity)} type="number" min="0" step="1" inputMode="numeric" dir="ltr" className="text-start" {...register('quantity', { valueAsNumber: true })} />
          </FormField>
          <FormField id="reason" label={t('inventory.adjust.reason')} error={errors.reason}>
            <Controller control={control} name="reason" render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger {...fieldAria('reason', errors.reason)} className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{ADJUSTMENT_REASONS.map((r) => <SelectItem key={r} value={r}>{t(`inventory.adjust.reasons.${r}`)}</SelectItem>)}</SelectContent>
              </Select>
            )} />
          </FormField>
        </div>

        <FormField id="note" label={t('inventory.adjust.note')} error={errors.note} hint={t('common.optional')}>
          <Input {...fieldAria('note', errors.note, true)} placeholder={t('inventory.adjust.notePlaceholder')} {...register('note')} />
        </FormField>

        <p className="rounded-lg border border-dashed px-3 py-2 text-sm" aria-live="polite">
          {next === null ? '—' : <>{t('inventory.adjust.newLevel')}: <strong className={cn('tabular', next < 0 && 'text-destructive')}>{f.number(next)}</strong></>}
        </p>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onDone} disabled={adjust.isPending}>{t('common.cancel')}</Button>
          <Button type="submit" disabled={adjust.isPending}>
            {adjust.isPending && <Loader2 className="animate-spin" />}
            {adjust.isPending ? t('common.saving') : t('inventory.adjust.submit')}
          </Button>
        </DialogFooter>
      </form>
    </>
  )
}
