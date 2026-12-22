import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { initials } from '@/lib/avatar'
import { cn } from '@/lib/utils'

/**
 * `decorative` renders the initials as generated content so they are not exposed as text — use it
 * when the avatar sits inside a control that already carries its own accessible name.
 */
export function UserAvatar({ name, hue, className, decorative = false }: { name: string; hue: number; className?: string; decorative?: boolean }) {
  return (
    <Avatar className={cn('size-8', className)}>
      <AvatarFallback
        className="text-[11px] font-semibold"
        style={{ background: `oklch(0.9 0.06 ${hue})`, color: `oklch(0.35 0.1 ${hue})` }}
      >
        {decorative ? <span aria-hidden="true" data-initials={initials(name)} className="after:content-[attr(data-initials)]" /> : initials(name)}
      </AvatarFallback>
    </Avatar>
  )
}
