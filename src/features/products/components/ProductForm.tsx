import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { FormField } from '@/components/shared/FormField'
import { fieldAria } from '@/components/shared/field-aria'
import { Panel } from '@/components/shared/Panel'
import { UnsavedChangesDialog } from '@/components/shared/UnsavedChangesDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useFormatters } from '@/hooks/use-formatters'
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes'
import { applyServerErrors } from '@/lib/forms'
import { useUiStore } from '@/stores/ui-store'
import type { Category } from '@/types/domain'
import { useStoreSettings } from '@/features/settings/queries'
import { emptyProduct } from '../defaults'
import { productFormSchema, type ProductFormValues } from '../schemas'
import { ImageManager } from './ImageManager'
import { VariantsEditor } from './VariantsEditor'

interface ProductFormProps {
  categories: Category[]
  initialValues?: ProductFormValues
  submitLabel: string
  isSubmitting: boolean
  cancelTo: string
  onSubmit: (values: ProductFormValues) => Promise<unknown>
}

const num = { valueAsNumber: true } as const

export function ProductForm({ categories, initialValues, submitLabel, isSubmitting, cancelTo, onSubmit }: ProductFormProps) {
  const { t } = useTranslation()
  const f = useFormatters()
  const language = useUiStore((s) => s.language)
  const { data: settings } = useStoreSettings()

  const { register, handleSubmit, control, setError, formState: { errors, isDirty } } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: initialValues ?? emptyProduct(categories[0]?.id ?? '', settings?.lowStockThreshold ?? 10),
  })

  const { blocker, saveAndLeave } = useUnsavedChanges(isDirty)

  const price = useWatch({ control, name: 'price' })
  const cost = useWatch({ control, name: 'cost' })
  const variants = useWatch({ control, name: 'variants' })
  const firstSku = useWatch({ control, name: 'variants.0.sku' })
  const margin = Number.isFinite(price) && price > 0 && Number.isFinite(cost) ? ((price - cost) / price) * 100 : null
  const totalStock = variants?.reduce((s, v) => s + (Number.isFinite(v.stock) ? v.stock : 0), 0) ?? 0

  const submit = handleSubmit(async (values) => {
    try {
      await saveAndLeave(() => onSubmit(values))
    } catch (err) {
      applyServerErrors(err, setError)
    }
  })

  return (
    <form onSubmit={submit} noValidate aria-label={submitLabel}>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Panel title={t('products.form.basics')}>
            <div className="grid gap-4">
              <FormField id="name" label={t('products.fields.name')} error={errors.name} required>
                <Input {...fieldAria('name', errors.name)} placeholder={t('products.fields.namePlaceholder')} {...register('name')} />
              </FormField>
              <FormField id="description" label={t('products.fields.description')} error={errors.description} hint={t('products.fields.descriptionHint')}>
                <Textarea {...fieldAria('description', errors.description, true)} rows={4} {...register('description')} />
              </FormField>
            </div>
          </Panel>

          <Panel title={t('products.form.media')} description={t('products.form.mediaHint')}>
            <Controller control={control} name="images" render={({ field }) => <ImageManager value={field.value} onChange={field.onChange} />} />
            {errors.images?.message && <p role="alert" className="mt-2 text-xs font-medium text-destructive">{t(errors.images.message, { defaultValue: errors.images.message })}</p>}
          </Panel>

          <Panel title={t('products.form.variants')} description={t('products.form.variantsHint', { count: totalStock, units: f.number(totalStock) })}>
            <VariantsEditor control={control} register={register} errors={errors} basePrice={Number.isFinite(price) ? price : 0} baseSku={firstSku?.split('-').slice(0, 3).join('-')} />
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title={t('products.form.organization')}>
            <div className="grid gap-4">
              <FormField id="categoryId" label={t('products.fields.category')} error={errors.categoryId} required>
                <Controller control={control} name="categoryId" render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger {...fieldAria('categoryId', errors.categoryId)} className="w-full"><SelectValue placeholder={t('products.fields.categoryPlaceholder')} /></SelectTrigger>
                    <SelectContent>{categories.map((c) => <SelectItem key={c.id} value={c.id}>{language === 'ar' ? c.nameAr : c.name}</SelectItem>)}</SelectContent>
                  </Select>
                )} />
              </FormField>
              <FormField id="status" label={t('products.fields.status')} error={errors.status} hint={t('products.fields.statusHint')}>
                <Controller control={control} name="status" render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger {...fieldAria('status', errors.status)} className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>{(['active', 'draft', 'archived'] as const).map((s) => <SelectItem key={s} value={s}>{t(`products.status.${s}`)}</SelectItem>)}</SelectContent>
                  </Select>
                )} />
              </FormField>
            </div>
          </Panel>

          <Panel title={t('products.form.pricing')}>
            <div className="grid gap-4">
              <FormField id="price" label={t('products.fields.price')} error={errors.price} required>
                <Input {...fieldAria('price', errors.price)} type="number" step="0.01" min="0" inputMode="decimal" dir="ltr" className="text-start" {...register('price', num)} />
              </FormField>
              <FormField id="compareAtPrice" label={t('products.fields.compareAt')} error={errors.compareAtPrice} hint={t('products.fields.compareAtHint')}>
                <Input {...fieldAria('compareAtPrice', errors.compareAtPrice, true)} type="number" step="0.01" min="0" inputMode="decimal" dir="ltr" className="text-start"
                  {...register('compareAtPrice', { setValueAs: (v) => (v === '' || v === null || v === undefined || Number.isNaN(Number(v)) ? null : Number(v)) })} />
              </FormField>
              <FormField id="cost" label={t('products.fields.cost')} error={errors.cost} hint={margin !== null ? t('products.fields.margin', { margin: f.percent(margin, 0) }) : t('products.fields.costHint')}>
                <Input {...fieldAria('cost', errors.cost, true)} type="number" step="0.01" min="0" inputMode="decimal" dir="ltr" className="text-start" {...register('cost', num)} />
              </FormField>
            </div>
          </Panel>

          <Panel title={t('products.form.inventory')}>
            <FormField id="reorderPoint" label={t('products.fields.reorderPoint')} error={errors.reorderPoint} hint={t('products.fields.reorderHint')}>
              <Input {...fieldAria('reorderPoint', errors.reorderPoint, true)} type="number" step="1" min="0" inputMode="numeric" dir="ltr" className="text-start" {...register('reorderPoint', num)} />
            </FormField>
          </Panel>
        </div>
      </div>

      <div className="sticky bottom-0 z-10 -mx-4 mt-6 flex items-center justify-end gap-2 border-t bg-background/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <Button asChild variant="ghost" disabled={isSubmitting}><Link to={cancelTo}>{t('common.cancel')}</Link></Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" />}
          {isSubmitting ? t('common.saving') : submitLabel}
        </Button>
      </div>
      <UnsavedChangesDialog blocker={blocker} />
    </form>
  )
}
