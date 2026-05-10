'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, PackagePlus, Package, ArrowUpFromLine, BarChart3, Users } from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { href: '/dashboard',  icon: Home,              label: 'Home'     },
  { href: '/donate',     icon: PackagePlus,       label: 'Log'      },
  { href: '/inventory',  icon: Package,           label: 'Stock'    },
  { href: '/distribute', icon: ArrowUpFromLine,   label: 'Give'     },
  { href: '/reports',    icon: BarChart3,         label: 'Reports'  },
  { href: '/visitors',   icon: Users,             label: 'Visitors' },
]

export default function BottomNav() {
  const pathname = usePathname()

  return (
    <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-sm
                    bg-white border-t border-warm-200 safe-bottom z-50">
      <div className="flex">
        {NAV_ITEMS.map(({ href, icon: Icon, label }) => {
          const active = pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'nav-item text-[9px] font-medium flex-1',
                active && 'active'
              )}
            >
              <Icon size={19} strokeWidth={active ? 2 : 1.5} />
              <span>{label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
