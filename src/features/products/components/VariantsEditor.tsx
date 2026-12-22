import { Plus, Trash2 } from 'lucide-react'
import { useFieldArray, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { ProductFormValues } from '../schemas'

interface VariantsEditorProps {
  control: Control<ProductFormValues>
  register: UseFormRegister<ProductFormValues>
  errors: FieldErrors<ProductFormValues>
  basePrice: number
  baseSku: string
}

const num = { valueAsNumber: true } as const

export function VariantsEditor({ control, register, errors, basePrice, baseSku }: VariantsEditorProps) {
  const { t } = useTranslation()
  const { fields, append, remove } = useFieldArray({ control, name: 'variants' })
  const listError = errors.variants?.root?.message ?? (errors.variants as { message?: string } | undefined)?.message

  const cellError = (index: number, key: 'name' | 'sku' | 'price' | 'stock') => {
    const message = errors.variants?.[index]?.[key]?.message
    return message ? (
      <p id={`variant-${index}-${key}-error`} role="alert" className="mt-1 text-xs font-medium text-destructive">{t(message, { defaultValue: message })}</p>
    ) : null
  }
  const aria = (index: number, key: 'name' | 'sku' | 'price' | 'stock') =>
    errors.variants?.[index]?.[key] ? { 'aria-invalid': true as const, 'aria-describedby': `variant-${index}-${key}-error` } : {}

  return (
    <div>
      {listError && <p role="alert" className="mb-3 text-sm font-medium text-destructive">{t(listError, { defaultValue: listError })}</p>}
      <ul className="space-y-3">
        {fields.map((field, index) => (
          <li key={field.id} className="rounded-xl border bg-muted/30 p-3 sm:p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-medium">{t('products.variants.itemTitle', { n: index + 1 })}</p>
              <Button type="button" variant="ghost" size="icon-xs" onClick={() => remove(index)} disabled={fields.length === 1} aria-label={t('products.variants.remove', { n: index + 1 })}>
                <Trash2 />
              </Button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <Label htmlFor={`variant-${index}-name`} className="mb-1.5">{t('products.variants.name')}</Label>
                <Input id={`variant-${index}-name`} placeholder={t('products.variants.namePlaceholder')} {...aria(index, 'name')} {...register(`variants.${index}.name`)} />
                {cellError(index, 'name')}
              </div>
              <div>
                <Label htmlFor={`variant-${index}-sku`} className="mb-1.5">SKU</Label>
                <Input id={`variant-${index}-sku`} dir="ltr" className="text-start font-mono text-[13px]" {...aria(index, 'sku')} {...register(`variants.${index}.sku`)} />
                {cellError(index, 'sku')}
              </div>
              <div>
                <Label htmlFor={`variant-${index}-price`} className="mb-1.5">{t('products.fields.price')}</Label>
                <Input id={`variant-${index}-price`} type="number" step="0.01" min="0" inputMode="decimal" dir="ltr" className="text-start" {...aria(index, 'price')} {...register(`variants.${index}.price`, num)} />
                {cellError(index, 'price')}
              </div>
              <div>
                <Label htmlFor={`variant-${index}-stock`} className="mb-1.5">{t('products.variants.stock')}</Label>
                <Input id={`variant-${index}-stock`} type="number" step="1" min="0" inputMode="numeric" dir="ltr" className="text-start" {...aria(index, 'stock')} {...register(`variants.${index}.stock`, num)} />
                {cellError(index, 'stock')}
              </div>
            </div>
          </li>
        ))}
      </ul>
      <Button
        type="button" variant="outline" size="sm" className="mt-3"
        onClick={() => append({ name: '', sku: `${baseSku || 'NX'}-${fields.length + 1}`, price: basePrice > 0 ? basePrice : 0, stock: 0, options: {} })}
        disabled={fields.length >= 24}
      >
        <Plus /> {t('products.variants.add')}
      </Button>
    </div>
  )
}
