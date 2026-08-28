'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/admin', label: 'Dashboard', exact: true },
  { href: '/admin/orders/active', label: 'Active Orders' },
  { href: '/admin/orders/map', label: 'Order Map' },
  { href: '/admin/orders', label: 'Order History', exact: true },
  { href: '/admin/menu', label: 'Menu' },
  { href: '/admin/settings', label: 'Settings' },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="border-t border-ink-800 bg-ink-800" aria-label="Admin sections">
      <ul className="no-scrollbar mx-auto flex w-full max-w-[1600px] gap-1 overflow-x-auto px-2">
        {LINKS.map((link) => {
          const active = link.exact
            ? pathname === link.href
            : pathname.startsWith(link.href);
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={`inline-block whitespace-nowrap px-4 py-3 text-sm font-semibold transition ${
                  active
                    ? 'border-b-2 border-brand-500 text-white'
                    : 'border-b-2 border-transparent text-ink-300 hover:text-white'
                }`}
              >
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
