import { ImagePlus, Loader2, Star, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ProductImage } from '@/components/shared/ProductImage'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { ACCEPTED_IMAGE_TYPES, MAX_UPLOAD_BYTES, compressImage } from '../image-utils'

interface ImageManagerProps {
  value: string[]
  onChange: (images: string[]) => void
  max?: number
  /** Used to give new products a default placeholder. */
  disabled?: boolean
}

export function ImageManager({ value, onChange, max = 6, disabled }: ImageManagerProps) {
  const { t } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return
    setBusy(true)
    // Keep every image that processed fine: one bad file must not throw away the rest of the batch.
    const added: string[] = []
    try {
      for (const file of Array.from(files)) {
        if (value.length + added.length >= max) { toast.error(t('validation.maxImages')); break }
        if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) { toast.error(t('products.images.badType', { name: file.name })); continue }
        if (file.size > MAX_UPLOAD_BYTES) { toast.error(t('products.images.tooBig', { name: file.name })); continue }
        try {
          added.push(await compressImage(file))
        } catch {
          toast.error(t('products.images.failed'))
        }
      }
      if (added.length > 0) onChange([...value, ...added])
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div>
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {value.map((src, index) => (
          <li key={`${index}-${src.slice(0, 24)}`} className="group relative">
            <ProductImage src={src} alt={t('products.images.alt', { n: index + 1 })} className={cn('aspect-square size-full rounded-xl', index === 0 && 'ring-2 ring-primary ring-offset-2 ring-offset-card')} />
            {index === 0 && (
              <span className="absolute start-1.5 top-1.5 inline-flex items-center gap-1 rounded-md bg-primary px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground"><Star className="size-2.5" /> {t('products.images.primary')}</span>
            )}
            <div className="absolute inset-x-1.5 bottom-1.5 flex justify-between gap-1 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
              {index > 0 ? (
                <Button type="button" size="icon-xs" variant="secondary" aria-label={t('products.images.makePrimary')} onClick={() => onChange([src, ...value.filter((_, i) => i !== index)])}><Star /></Button>
              ) : <span />}
              <Button type="button" size="icon-xs" variant="destructive" aria-label={t('products.images.remove', { n: index + 1 })} onClick={() => onChange(value.filter((_, i) => i !== index))}><Trash2 /></Button>
            </div>
          </li>
        ))}
        {value.length < max && (
          <li>
            <button
              type="button"
              disabled={disabled || busy}
              onClick={() => inputRef.current?.click()}
              className="grid aspect-square w-full place-items-center rounded-xl border-2 border-dashed text-muted-foreground transition-colors hover:border-primary/60 hover:bg-accent/40 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              <span className="flex flex-col items-center gap-1 text-xs font-medium">
                {busy ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}
                {busy ? t('products.images.processing') : t('products.images.add')}
              </span>
            </button>
          </li>
        )}
      </ul>
      <input ref={inputRef} type="file" accept={ACCEPTED_IMAGE_TYPES.join(',')} multiple className="sr-only" tabIndex={-1} onChange={(e) => void addFiles(e.target.files)} aria-label={t('products.images.upload')} />
      <p className="mt-2 text-xs text-muted-foreground">{t('products.images.hint', { max })}</p>
    </div>
  )
}
