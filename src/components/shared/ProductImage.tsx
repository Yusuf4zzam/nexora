import {
  BedDouble, BookOpen, Briefcase, Coffee, Cpu, Crown, Droplet, Dumbbell, Flame, Footprints, Glasses, Headphones, House,
  Keyboard, Lamp, Mountain, Package, PenLine, Shirt, Sparkles, Sun, Utensils, Volume2, Wallet, Watch, Zap, type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const GLYPHS: Record<string, LucideIcon> = {
  shirt: Shirt, footprints: Footprints, briefcase: Briefcase, wallet: Wallet, glasses: Glasses, crown: Crown, watch: Watch,
  coffee: Coffee, bed: BedDouble, lamp: Lamp, home: House, flame: Flame, utensils: Utensils, headphones: Headphones,
  speaker: Volume2, zap: Zap, keyboard: Keyboard, cpu: Cpu, droplet: Droplet, sparkles: Sparkles, sun: Sun,
  dumbbell: Dumbbell, mountain: Mountain, book: BookOpen, pen: PenLine, package: Package,
}

interface ProductImageProps {
  /** `gen:<hue>:<glyph>` placeholder, or a `data:`/http URL. */
  src: string | undefined
  alt?: string
  className?: string
  iconClassName?: string
}

/**
 * Seeded catalogue images are rendered procedurally (gradient + glyph) so the app
 * ships zero image weight; uploaded images are small, pre-compressed data URLs.
 */
export function ProductImage({ src, alt = '', className, iconClassName }: ProductImageProps) {
  if (src && !src.startsWith('gen:')) {
    return <img src={src} alt={alt} loading="lazy" decoding="async" width={160} height={160} className={cn('size-10 rounded-lg bg-muted object-cover', className)} />
  }
  const [, hueRaw, glyph] = (src ?? 'gen:185:package').split(':')
  const hue = Number(hueRaw) || 185
  const Icon = GLYPHS[glyph ?? ''] ?? Package
  return (
    <span
      role={alt ? 'img' : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      className={cn('grid size-10 shrink-0 place-items-center overflow-hidden rounded-lg', className)}
      style={{ background: `linear-gradient(145deg, oklch(0.93 0.05 ${hue}), oklch(0.82 0.09 ${(hue + 25) % 360}))`, color: `oklch(0.38 0.09 ${hue})` }}
    >
      <Icon className={cn('size-1/2', iconClassName)} strokeWidth={1.6} />
    </span>
  )
}
