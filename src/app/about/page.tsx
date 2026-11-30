'use client';
import React, { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Mail,
  Phone,
  MapPin,
  CheckCircle,
  Info,
  MessageSquare,
  Loader2,
  ShieldCheck,
  Sparkles,
  ChevronDown,
  Clock,
} from 'lucide-react';

const FAQS = [
  {
    q: 'How does the 7-day tiered cancellation protection work?',
    a: 'Cancel 7 or more days prior to check-in for a 100% full refund. Cancellations 3–7 days prior receive a 95% refund, and cancellations within 72 hours receive a 90% refund directly to your original payment method.',
  },
  {
    q: 'Can I bundle airport yacht transfers, dining, or spa rituals during booking?',
    a: 'Yes. Every resort reservation page lets you select curated add-on services and calculate an itemized stay invoice prior to checkout.',
  },
  {
    q: 'How do I receive my check-in pass and digital invoice?',
    a: 'Once payment completes via Dodo Payments, an HTML confirmation receipt is emailed immediately and your booking updates in real time inside your Guest Dashboard.',
  },
];

function AboutPageContent({ initialInquiry }: { initialInquiry: string }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState(
    initialInquiry ? `Hello Concierge Team, I would like to inquire about: ${initialInquiry}` : ''
  );
  const [loading, setLoading] = useState(false);
  const [sentMsg, setSentMsg] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSentMsg('');
    try {
      await new Promise((resolve) => setTimeout(resolve, 900));
      setSentMsg('Inquiry submitted. Our concierge desk will reach out within 2 hours.');
      setName('');
      setEmail('');
      setMessage('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#141414] text-[#E5E5E5] pb-24 pt-24 sm:pt-32 relative overflow-x-clip">
      <div className="absolute top-[15%] left-[-10%] w-[450px] h-[450px] bg-brand-accent/6 rounded-full blur-[130px] pointer-events-none" />
      <div className="absolute bottom-[15%] right-[-10%] w-[450px] h-[450px] bg-brand-accent/5 rounded-full blur-[130px] pointer-events-none" />

      {/* 1. Header Banner */}
      <section className="py-8 sm:py-14 px-4 sm:px-8 text-center space-y-4 relative z-10 max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 rounded-full bg-brand-accent/10 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-brand-accent border border-brand-accent/25">
          <Sparkles className="h-3.5 w-3.5" />
          <span>bookme.com Global Concierge</span>
        </div>
        <h1 className="font-heading text-3xl sm:text-5xl lg:text-6xl font-normal tracking-tight text-white leading-tight">
          Hospitality Crafted Around Calm
        </h1>
        <p className="mx-auto max-w-xl text-[#A0A0A0] text-xs sm:text-sm leading-relaxed">
          Our operations hosts and regional concierges are available 24/7 for custom spa bookings, private transfers, group charters, and reservation assistance.
        </p>
      </section>

      {/* 2. Brand Philosophy Pillars */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
        {[
          {
            icon: ShieldCheck,
            title: 'Verified Properties',
            desc: 'Every villa, suite, and alpine chalet is inspected for architectural proportion, privacy, and service standards.',
          },
          {
            icon: Clock,
            title: 'Two-Hour Response',
            desc: 'Direct access to regional hospitality leads across Maldives, Bali, Santorini, Swiss Alps, and Kyoto.',
          },
          {
            icon: Sparkles,
            title: 'End-to-End Care',
            desc: 'Seamless coordination from provisional hold and Dodo checkout through housekeeping turnover and arrival.',
          },
        ].map(({ icon: Icon, title, desc }) => (
          <div
            key={title}
            className="bg-[#1A1A1A] border border-white/8 rounded-2xl p-6 space-y-3"
          >
            <div className="w-10 h-10 rounded-xl bg-brand-accent/10 border border-brand-accent/25 flex items-center justify-center text-brand-accent">
              <Icon className="h-4.5 w-4.5" />
            </div>
            <h2 className="font-heading text-xl text-white">{title}</h2>
            <p className="text-xs text-[#A0A0A0] leading-relaxed">{desc}</p>
          </div>
        ))}
      </section>

      {/* 3. Concierge Form + Contact Channels */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 relative z-10">
        <div className="lg:col-span-7 bg-[#1A1A1A] rounded-2xl p-6 sm:p-8 border border-white/10 shadow-2xl space-y-6">
          <div>
            <h2 className="font-heading text-2xl text-white">Submit Concierge Inquiry</h2>
            <span className="text-[10px] text-[#8A8A8A] font-bold uppercase tracking-[0.2em] block mt-1">
              24/7 Priority Guest Desk
            </span>
          </div>

          {sentMsg && (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-4 text-xs text-emerald-300 font-medium flex items-center gap-2.5">
              <CheckCircle className="h-4.5 w-4.5 text-emerald-400 shrink-0" />
              <span>{sentMsg}</span>
            </div>
          )}

          <form onSubmit={handleContactSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[#8A8A8A] uppercase mb-1.5 font-bold tracking-wider text-[10px]">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Elena Rostova"
                  className="w-full rounded-xl bg-[#141414] border border-white/10 py-3.5 px-4 text-white outline-none focus:border-brand-accent transition-colors"
                />
              </div>

              <div>
                <label className="block text-[#8A8A8A] uppercase mb-1.5 font-bold tracking-wider text-[10px]">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. elena@domain.com"
                  className="w-full rounded-xl bg-[#141414] border border-white/10 py-3.5 px-4 text-white outline-none focus:border-brand-accent transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-[#8A8A8A] uppercase mb-1.5 font-bold tracking-wider text-[10px]">
                How Can Our Concierge Assist?
              </label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share preferred resort, dates, private yacht transfers, or bespoke celebration arrangements..."
                className="w-full rounded-xl bg-[#141414] border border-white/10 py-3.5 px-4 text-white outline-none focus:border-brand-accent transition-colors resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-brand-accent hover:bg-brand-accent-hover text-white font-bold uppercase tracking-wider py-4 text-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Submitting Request...</span>
                </>
              ) : (
                <>
                  <MessageSquare className="h-4 w-4" />
                  <span>Submit Inquiry</span>
                </>
              )}
            </button>
          </form>
        </div>

        <div className="lg:col-span-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            {[
              { icon: Phone, label: 'Direct Telephony Desk', value: '+1 800-BOOKME-COM' },
              { icon: Mail, label: 'Concierge Correspondence', value: 'concierge@bookme.com' },
              {
                icon: MapPin,
                label: 'Global Operations HQ',
                value: '750 Luxury Promenade, North Malé Atoll, Maldives',
              },
            ].map(({ icon: Icon, label, value }) => (
              <div
                key={label}
                className="bg-[#1A1A1A] rounded-2xl p-5 border border-white/8 flex items-center gap-4"
              >
                <div className="h-11 w-11 rounded-xl bg-brand-accent/10 flex items-center justify-center text-brand-accent border border-brand-accent/25 shrink-0">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <span className="block text-[9px] text-[#8A8A8A] font-bold uppercase tracking-widest">
                    {label}
                  </span>
                  <span className="text-sm font-semibold text-white block truncate mt-0.5">
                    {value}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div
            id="policies"
            className="bg-[#1A1A1A] rounded-2xl p-6 border border-brand-accent/20 space-y-2.5"
          >
            <h3 className="font-bold text-white text-xs flex items-center gap-2 uppercase tracking-wider">
              <Info className="h-4 w-4 text-brand-accent shrink-0" />
              <span>Policies, Privacy &amp; Refunds</span>
            </h3>
            <p className="text-[#A0A0A0] text-xs leading-relaxed">
              Online reservations issue instant suite holds. Full refunds apply 7+ days before check-in; 95% applies 3–7 days prior; 90% applies within 72 hours. Guest personal details are strictly encrypted and never sold to third parties.
            </p>
          </div>
        </div>
      </section>

      {/* 4. FAQ Accordion */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 pt-8 relative z-10 space-y-6">
        <div className="text-center space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-brand-accent">
            FREQUENTLY ASKED
          </span>
          <h2 className="font-heading text-2xl sm:text-3xl text-white">
            Guest Policies &amp; Answers
          </h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={idx}
                className="bg-[#1A1A1A] border border-white/8 rounded-2xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                >
                  <span className="text-sm font-semibold text-white">{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-brand-accent shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 text-xs text-[#A0A0A0] leading-relaxed border-t border-white/6 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function AboutSearchWrapper() {
  const searchParams = useSearchParams();
  const initialInquiry = searchParams.get('inquiry') || '';
  return <AboutPageContent key={initialInquiry} initialInquiry={initialInquiry} />;
}

export default function AboutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#141414] flex items-center justify-center">
          <Loader2 className="h-8 w-8 text-brand-accent animate-spin" />
        </div>
      }
    >
      <AboutSearchWrapper />
    </Suspense>
  );
}
