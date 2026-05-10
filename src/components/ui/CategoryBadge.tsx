import { cn } from '@/lib/utils'
import { CATEGORY_CONFIG } from '@/lib/constants'
import type { ItemCategory } from '@/types'

interface CategoryBadgeProps {
  category: ItemCategory
  showIcon?: boolean
  size?: 'sm' | 'md'
  className?: string
}

export default function CategoryBadge({
  category,
  showIcon = true,
  size = 'sm',
  className,
}: CategoryBadgeProps) {
  const config = CATEGORY_CONFIG[category]

  return (
    <span className={cn(
      'inline-flex items-center gap-1 rounded-full font-medium',
      config.color, config.textColor,
      size === 'sm' ? 'text-xs px-2 py-0.5' : 'text-sm px-3 py-1',
      className
    )}>
      {showIcon && <span className="text-[11px]">{config.icon}</span>}
      {category}
    </span>
  )
}

// Icon-only version for compact views
export function CategoryIcon({ category, size = 36 }: { category: ItemCategory; size?: number }) {
  const config = CATEGORY_CONFIG[category]
  return (
    <div
      className={cn('rounded-xl flex items-center justify-center flex-shrink-0', config.color)}
      style={{ width: size, height: size, fontSize: size * 0.45 }}
    >
      {config.icon}
    </div>
  )
}
