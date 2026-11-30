'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { Compass, X } from 'lucide-react';

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = useSession();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showFloatingHeader, setShowFloatingHeader] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setShowFloatingHeader(window.scrollY > 80);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileMenuOpen]);

  const isActive = (path: string) => {
    if (path === '/resorts' && pathname?.startsWith('/resorts')) return true;
    if (path === '/book' && pathname?.startsWith('/book')) return true;
    return pathname === path;
  };

  const linkStyle = (path: string) =>
    `relative py-1 transition-colors uppercase tracking-[0.2em] text-[11px] font-semibold whitespace-nowrap ${
      isActive(path)
        ? 'text-brand-accent after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[1.5px] after:bg-brand-accent'
        : 'text-[#A0A0A0] hover:text-white'
    }`;

  if (pathname?.startsWith('/dashboard')) return null;

  const isSolid = showFloatingHeader || pathname !== '/';

  return (
    <>
      <nav
        aria-label="Primary Navigation"
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 border-b ${
          isSolid
            ? 'bg-[#141414]/92 backdrop-blur-xl py-3.5 px-4 sm:px-6 md:px-12 lg:px-16 border-white/10 shadow-[0_10px_30px_rgba(0,0,0,0.45)]'
            : 'bg-gradient-to-b from-[#0D0D0D]/80 via-[#0D0D0D]/35 to-transparent py-4 md:py-5 px-4 sm:px-6 md:px-12 lg:px-16 border-transparent'
        }`}
      >
        <div className="max-w-[1600px] mx-auto flex items-center justify-between gap-4">
          {/* Brand logo */}
          <Link
            href="/"
            className="flex items-center gap-2.5 select-none group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent rounded-md"
          >
            <span className="w-8 h-8 rounded-xl bg-brand-accent/15 border border-brand-accent/35 flex items-center justify-center group-hover:bg-brand-accent/25 transition-colors">
              <Compass className="h-4 w-4 text-brand-accent" />
            </span>
            <span className="font-heading text-lg sm:text-xl md:text-2xl font-semibold tracking-wide text-white transition-colors">
              BOOKME<span className="text-brand-accent">.COM</span>
            </span>
          </Link>

          {/* Center menu links */}
          <div className="hidden md:flex items-center gap-7 lg:gap-10">
            <Link href="/resorts" className={linkStyle('/resorts')}>
              Destinations
            </Link>
            <Link href="/book" className={linkStyle('/book')}>
              Stays Map
            </Link>
            <Link href="/about" className={linkStyle('/about')}>
              Concierge &amp; Story
            </Link>
          </div>

          {/* Right action buttons */}
          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-3">
              {session ? (
                <>
                  <button
                    type="button"
                    onClick={() => router.push('/dashboard')}
                    className="bg-brand-accent hover:bg-brand-accent-hover text-white text-[11px] font-bold uppercase tracking-[0.14em] py-2.5 px-5 rounded-lg transition-all active:scale-95 cursor-pointer"
                  >
                    Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => signOut({ callbackUrl: '/' })}
                    className="text-[#A0A0A0] hover:text-white border border-white/10 hover:border-white/25 text-[11px] font-semibold uppercase tracking-[0.14em] py-2.5 px-4 rounded-lg transition-colors cursor-pointer"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => router.push('/login')}
                    className="text-[#E5E5E5] hover:text-white border border-white/15 hover:border-white/30 text-[11px] font-semibold uppercase tracking-[0.14em] py-2.5 px-4 rounded-lg transition-all cursor-pointer"
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push('/resorts')}
                    className="bg-brand-accent hover:bg-brand-accent-hover text-white text-[11px] font-bold uppercase tracking-[0.14em] py-2.5 px-5 rounded-lg transition-all active:scale-95 cursor-pointer"
                  >
                    Book Now
                  </button>
                </>
              )}
            </div>

            {/* Mobile menu trigger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden flex flex-col items-center justify-center w-10 h-10 gap-1.5 rounded-xl bg-white/5 border border-white/10 cursor-pointer transition-colors hover:bg-white/10"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              <span
                className={`w-4.5 h-[1.5px] bg-white transition-all duration-300 ${
                  mobileMenuOpen ? 'rotate-45 translate-y-[4.5px]' : ''
                }`}
              />
              <span
                className={`w-4.5 h-[1.5px] bg-white transition-all duration-300 ${
                  mobileMenuOpen ? 'opacity-0' : ''
                }`}
              />
              <span
                className={`w-4.5 h-[1.5px] bg-white transition-all duration-300 ${
                  mobileMenuOpen ? '-rotate-45 -translate-y-[4.5px]' : ''
                }`}
              />
            </button>
          </div>
        </div>
      </nav>

      {/* Full-Screen Mobile Navigation Overlay */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
          className="fixed inset-0 z-[999] bg-[#0D0D0D]/98 backdrop-blur-2xl w-full h-full min-h-[100dvh] md:hidden flex flex-col justify-between p-6 sm:p-8 overflow-y-auto animate-modal-fade"
        >
          {/* Top Bar inside overlay */}
          <div className="flex items-center justify-between border-b border-white/10 pb-5 shrink-0">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2"
            >
              <span className="font-heading text-xl font-semibold tracking-wider text-white">
                BOOKME<span className="text-brand-accent">.COM</span>
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="w-10 h-10 rounded-xl bg-white/5 border border-white/15 flex items-center justify-center text-white hover:bg-white/15 transition-all active:scale-95 cursor-pointer"
              aria-label="Close navigation menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Center Navigation Links */}
          <div className="flex flex-col gap-5 my-auto py-8">
            <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-brand-accent">
              Navigation Menu
            </p>
            {[
              { num: '01.', label: 'Home Overview', href: '/' },
              { num: '02.', label: 'Explore Destinations', href: '/resorts' },
              { num: '03.', label: 'Interactive Stays Map', href: '/book' },
              { num: '04.', label: 'Concierge & Story', href: '/about' },
            ].map((item) => {
              const active =
                item.href === '/'
                  ? pathname === '/'
                  : pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-baseline gap-3 text-2xl sm:text-3xl font-heading font-normal tracking-wide transition-colors ${
                    active ? 'text-brand-accent' : 'text-[#D6D3CE] hover:text-white'
                  }`}
                >
                  <span className="text-xs font-mono text-[#73706B]">{item.num}</span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Bottom Session & Action Drawer */}
          <div className="border-t border-white/10 pt-5 flex flex-col gap-3.5 shrink-0 pb-4">
            {session ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3 bg-[#1A1A1A] p-3.5 rounded-xl border border-white/10">
                  <div className="w-9 h-9 rounded-full bg-brand-accent/20 border border-brand-accent/30 text-brand-accent flex items-center justify-center font-bold text-xs shrink-0">
                    {session.user?.name?.[0]?.toUpperCase() || 'U'}
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-white block truncate">
                      {session.user?.name}
                    </span>
                    <span className="text-[11px] text-[#8A8A8A] block truncate">
                      {session.user?.email}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      router.push('/dashboard');
                    }}
                    className="bg-brand-accent hover:bg-brand-accent-hover text-white text-xs font-bold uppercase tracking-wider py-3.5 rounded-xl transition-all cursor-pointer text-center"
                  >
                    Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      signOut({ callbackUrl: '/' });
                    }}
                    className="border border-white/15 hover:border-white/30 text-[#D6D3CE] hover:text-white text-xs font-bold uppercase tracking-wider py-3.5 rounded-xl transition-all cursor-pointer text-center"
                  >
                    Log Out
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    router.push('/login');
                  }}
                  className="bg-brand-accent hover:bg-brand-accent-hover text-white text-xs font-bold uppercase tracking-wider py-3.5 rounded-xl transition-all cursor-pointer text-center"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    router.push('/login?tab=register');
                  }}
                  className="border border-brand-accent/40 hover:border-brand-accent text-brand-accent hover:text-white text-xs font-bold uppercase tracking-wider py-3.5 rounded-xl transition-all cursor-pointer text-center"
                >
                  Create Account
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
