'use client';
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Home, Compass, MapPin, User } from 'lucide-react';

export default function MobileDock() {
  const pathname = usePathname();
  const { data: session } = useSession();

  if (
    pathname?.startsWith('/dashboard') ||
    pathname?.startsWith('/login') ||
    pathname?.startsWith('/checkout')
  ) {
    return null;
  }

  const navItems = [
    { label: 'Home', href: '/', icon: Home },
    { label: 'Resorts', href: '/resorts', icon: Compass },
    { label: 'Map', href: '/book?view=map', icon: MapPin },
    {
      label: session ? 'Account' : 'Sign In',
      href: session ? '/dashboard' : '/login',
      icon: User,
    },
  ];

  return (
    <nav
      aria-label="Mobile Quick Navigation"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 flex items-center justify-around bg-[#141414]/92 backdrop-blur-xl border border-white/12 px-4 py-2.5 rounded-2xl shadow-[0_16px_36px_rgba(0,0,0,0.75)] md:hidden w-[calc(100%-2rem)] max-w-[380px]"
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const basePath = item.href.split('?')[0];
        const isActive =
          basePath === '/'
            ? pathname === '/'
            : pathname?.startsWith(basePath);

        return (
          <Link
            key={item.label}
            href={item.href}
            className={`flex flex-col items-center gap-1 transition-all duration-200 relative px-3.5 py-1.5 rounded-xl ${
              isActive
                ? 'text-brand-accent bg-brand-accent/12'
                : 'text-[#8A8A8A] hover:text-[#E5E5E5]'
            }`}
          >
            <Icon className="h-4.5 w-4.5 stroke-[1.75]" />
            <span className="text-[9px] font-semibold uppercase tracking-wider">
              {item.label}
            </span>
            {isActive && (
              <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 bg-brand-accent rounded-full" />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
