'use client';
import { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { MapPin, Phone, Mail, ChevronRight, ArrowUp, Loader2, Check } from 'lucide-react';

export default function Footer() {
  const pathname = usePathname();
  const router = useRouter();
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [footerEmail, setFooterEmail] = useState('');
  const [footerSubscribed, setFooterSubscribed] = useState(false);
  const [footerSubscribing, setFooterSubscribing] = useState(false);

  const handleFooterSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!footerEmail.trim() || !footerEmail.includes('@')) return;
    setFooterSubscribing(true);
    setTimeout(() => {
      setFooterSubscribing(false);
      setFooterSubscribed(true);
      setFooterEmail('');
    }, 800);
  };

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 450);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (pathname?.startsWith('/dashboard')) return null;

  const year = new Date().getFullYear();

  return (
    <footer className="relative w-full bg-[#0D0D0D] text-[#8A8A8A] border-t border-white/10 overflow-hidden pb-24 md:pb-0 z-20">
      {/* Subtle architectural editorial watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute -bottom-8 left-1/2 -translate-x-1/2 opacity-[0.025] whitespace-nowrap"
      >
        <span className="font-heading text-[110px] sm:text-[180px] md:text-[240px] font-bold text-white leading-none tracking-tighter">
          BOOKME
        </span>
      </div>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-16 pt-14 md:pt-20 pb-10 relative z-10 space-y-12">
        {/* Top Brand & CTA Row */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between pb-8 border-b border-white/10 gap-6">
          <div className="space-y-2 max-w-md">
            <Link href="/" className="inline-block group">
              <span className="font-heading text-2xl font-semibold tracking-wide text-white">
                BOOKME<span className="text-brand-accent">.COM</span>
              </span>
            </Link>
            <p className="text-xs text-[#8A8A8A] leading-relaxed">
              Curating quiet luxury sanctuaries across 30+ destinations worldwide. From overwater lagoons to alpine ridge chalets.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-[#A0A0A0] font-medium">Ready for your next escape?</span>
            <button
              type="button"
              onClick={() => router.push('/resorts')}
              className="bg-brand-accent hover:bg-brand-accent-hover text-white text-[11px] font-bold uppercase tracking-wider px-6 py-3 rounded-lg transition-all active:scale-95 cursor-pointer"
            >
              Explore Stays
            </button>
          </div>
        </div>

        {/* Multi-column navigation */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 lg:gap-10">
          {/* Column 1: Collections */}
          <div className="flex flex-col gap-3">
            <h4 className="text-[10px] font-bold uppercase text-brand-accent tracking-[0.22em] mb-1">
              Collections
            </h4>
            {[
              { label: 'All Resorts', href: '/resorts' },
              { label: 'Interactive Map', href: '/book' },
              { label: 'Tropical Islands', href: '/resorts?type=tropical' },
              { label: 'Alpine Chalets', href: '/resorts?type=alpine' },
            ].map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="text-xs text-[#A0A0A0] hover:text-white transition-colors w-fit"
              >
                {item.label}
              </Link>
            ))}
          </div>

          {/* Column 2: Destinations */}
          <div className="flex flex-col gap-3">
            <h4 className="text-[10px] font-bold uppercase text-brand-accent tracking-[0.22em] mb-1">
              Destinations
            </h4>
            {['Maldives', 'Bali', 'Santorini', 'Swiss Alps'].map((dest) => (
              <Link
                key={dest}
                href={`/resorts?query=${encodeURIComponent(dest)}`}
                className="text-xs text-[#A0A0A0] hover:text-white transition-colors flex items-center gap-1.5 w-fit group"
              >
                <MapPin className="h-3 w-3 text-[#666] group-hover:text-brand-accent transition-colors shrink-0" />
                <span>{dest}</span>
              </Link>
            ))}
          </div>

          {/* Column 3: Concierge & Support */}
          <div className="flex flex-col gap-3 col-span-2 sm:col-span-1">
            <h4 className="text-[10px] font-bold uppercase text-brand-accent tracking-[0.22em] mb-1">
              Concierge Desk
            </h4>
            <div className="flex items-center gap-2 text-xs text-[#A0A0A0]">
              <Phone className="h-3.5 w-3.5 text-brand-accent shrink-0" />
              <span>+1 800-BOOKME-COM</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#A0A0A0]">
              <Mail className="h-3.5 w-3.5 text-brand-accent shrink-0" />
              <span>concierge@bookme.com</span>
            </div>
            <Link
              href="/about"
              className="text-xs text-[#A0A0A0] hover:text-white transition-colors w-fit mt-1"
            >
              24/7 Guest Inquiries &rarr;
            </Link>
          </div>

          {/* Column 4: Private Dispatch Newsletter */}
          <div className="flex flex-col gap-3 col-span-2 sm:col-span-1">
            <h4 className="text-[10px] font-bold uppercase text-brand-accent tracking-[0.22em] mb-1">
              Private Dispatch
            </h4>
            <p className="text-[11px] text-[#8A8A8A] leading-relaxed">
              Receive private villa openings and members-only seasonal offers.
            </p>
            {footerSubscribed ? (
              <div className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3.5 py-2.5 flex items-center gap-2 animate-fade-in">
                <Check className="h-3.5 w-3.5 shrink-0" />
                <span>Subscribed to Private Dispatch</span>
              </div>
            ) : (
              <form
                onSubmit={handleFooterSubscribe}
                className="flex bg-white/[0.04] border border-white/10 focus-within:border-brand-accent rounded-xl p-1 transition-colors"
              >
                <input
                  type="email"
                  placeholder="Email address"
                  aria-label="Newsletter email address"
                  value={footerEmail}
                  onChange={(e) => setFooterEmail(e.target.value)}
                  className="bg-transparent text-xs text-white placeholder:text-[#666] outline-none px-3 py-1.5 flex-1 min-w-0 font-medium"
                  required
                />
                <button
                  type="submit"
                  disabled={footerSubscribing}
                  aria-label="Subscribe to newsletter"
                  className="bg-brand-accent hover:bg-brand-accent-hover text-white p-2 rounded-lg transition-all shrink-0 active:scale-95 disabled:opacity-50 flex items-center justify-center cursor-pointer"
                >
                  {footerSubscribing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5" />
                  )}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between pt-8 border-t border-white/10 text-[11px] text-[#666] gap-4">
          <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-5 text-center sm:text-left">
            <span>&copy; {year} bookme.com. All rights reserved.</span>
            <div className="flex items-center gap-4 text-[#8A8A8A]">
              <Link href="/about#policies" className="hover:text-white transition-colors">
                Terms
              </Link>
              <Link href="/about#policies" className="hover:text-white transition-colors">
                Privacy
              </Link>
              <Link href="/about#policies" className="hover:text-white transition-colors">
                Refund Policy
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {['Visa', 'Mastercard', 'Amex', 'Dodo Pay'].map((pm) => (
              <span
                key={pm}
                className="text-[10px] font-bold text-[#8A8A8A] bg-white/[0.03] px-2.5 py-1 rounded-md border border-white/10 uppercase tracking-wider select-none"
              >
                {pm}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Floating Scroll Top button */}
      {showScrollTop && (
        <button
          type="button"
          onClick={scrollToTop}
          className="fixed bottom-24 md:bottom-8 right-4 md:right-8 z-40 p-3 bg-[#1A1A1A]/90 backdrop-blur-md hover:bg-brand-accent text-white rounded-xl border border-white/15 hover:border-brand-accent shadow-xl transition-all hover:scale-105 active:scale-95 cursor-pointer animate-fade-in flex items-center justify-center"
          aria-label="Back to top"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      )}
    </footer>
  );
}
