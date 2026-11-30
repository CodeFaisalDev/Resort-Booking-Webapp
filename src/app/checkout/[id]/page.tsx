'use client';
import React, { useState, useEffect, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import SafeImage from '@/components/SafeImage';
import {
  ShieldCheck,
  CreditCard,
  Lock,
  Loader2,
  Calendar,
  MapPin,
  Building,
  CheckCircle2,
  ChevronLeft,
  Phone,
  Mail,
  User,
  Clock,
  AlertCircle,
  ShieldAlert,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface ServiceDetails {
  id: string;
  name: string;
  category: string;
  subtotal: number;
}

interface ReservationDetails {
  id: string;
  checkIn: string;
  checkOut: string;
  totalAmount: string;
  roomNum: string;
  roomTypeName: string;
  resortName: string;
  resortLocation: string;
  resortImage: string;
  roomBasePrice: number;
  numGuests: number;
  status?: string;
  guest: {
    fullName: string;
    email: string;
    phone: string;
  };
  services: ServiceDetails[];
  billingAddress: string;
  billingCity: string;
  billingState: string;
  billingZip: string;
  billingCountry: string;
}

function CheckoutPageContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const reservationId = params.id as string;
  const isSuccessReturn = searchParams.get('success') === 'true';

  const [resDetails, setResDetails] = useState<ReservationDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [completed, setCompleted] = useState(false);
  const [guestPhone, setGuestPhone] = useState('');
  const checkingPayment = isSuccessReturn && !completed && !error;

  useEffect(() => {
    async function fetchDetails() {
      try {
        const res = await fetch(`/api/checkout/${reservationId}`);
        const data = await res.json();
        if (res.ok) {
          setResDetails(data);
          setGuestPhone(data.guest?.phone || '');
          if (data.status === 'CONFIRMED') {
            setCompleted(true);
          }
        } else {
          setError(data.error || 'Failed loading checkout invoice.');
        }
      } catch {
        setError('Error loading checkout details.');
      }
    }
    fetchDetails();
  }, [reservationId]);

  useEffect(() => {
    if (!isSuccessReturn || completed) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/checkout/${reservationId}`);
        if (res.ok) {
          const data = await res.json();
          if (data.status === 'CONFIRMED') {
            clearInterval(interval);
            setCompleted(true);

            confetti({
              particleCount: 120,
              spread: 75,
              origin: { y: 0.6 },
            });

            setTimeout(() => {
              router.push('/dashboard');
            }, 2600);
          }
        }
      } catch (err) {
        console.error('Error checking payment status:', err);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [isSuccessReturn, completed, reservationId, router]);

  const handleDodoPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch(`/api/checkout/${reservationId}/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ guestPhone }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to create checkout session.');
      } else if (data.checkout_url) {
        window.location.href = data.checkout_url;
      } else {
        setError('Checkout session URL not returned.');
      }
    } catch {
      setError('An error occurred connecting to the Dodo Payments gateway.');
    } finally {
      setLoading(false);
    }
  };

  if (error) {
    return (
      <div className="min-h-screen bg-[#141414] text-white flex flex-col justify-center items-center p-4 py-28">
        <div className="bg-[#1A1A1A] border border-white/10 max-w-md w-full p-6 sm:p-8 rounded-2xl text-center shadow-2xl space-y-4">
          <AlertCircle className="w-11 h-11 text-rose-400 mx-auto" />
          <h2 className="text-2xl font-heading text-white">Checkout Notice</h2>
          <p className="text-rose-300 text-xs font-medium leading-relaxed">{error}</p>
          <button
            type="button"
            onClick={() => {
              setError('');
              router.push('/dashboard');
            }}
            className="w-full rounded-xl bg-brand-accent hover:bg-brand-accent-hover text-white py-3.5 font-bold uppercase text-xs tracking-wider cursor-pointer transition-all"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (!resDetails) {
    return (
      <div className="min-h-screen bg-[#141414] text-white flex flex-col justify-center items-center gap-3 py-32">
        <Loader2 className="w-9 h-9 text-brand-accent animate-spin" />
        <p className="text-[#8A8A8A] text-xs font-mono uppercase tracking-widest">
          Preparing Luxury Checkout Session...
        </p>
      </div>
    );
  }

  const checkInDate = new Date(resDetails.checkIn);
  const checkOutDate = new Date(resDetails.checkOut);
  const nights = Math.max(
    1,
    Math.round((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24))
  );
  const staySubtotal = nights * resDetails.roomBasePrice;
  const servicesSubtotal = resDetails.services.reduce((acc, s) => acc + s.subtotal, 0);
  const calculatedSubtotal = staySubtotal + servicesSubtotal;
  const grandTotal = Number(resDetails.totalAmount);
  const taxes = Math.max(0, grandTotal - calculatedSubtotal);

  return (
    <div className="min-h-screen bg-[#141414] text-[#E5E5E5] flex flex-col justify-between overflow-x-clip w-full">
      <main className="flex-1 pt-24 sm:pt-28 pb-20 px-4 sm:px-8 max-w-6xl mx-auto w-full">
        <button
          type="button"
          onClick={() => router.push('/dashboard')}
          className="inline-flex items-center gap-2 text-[#A0A0A0] hover:text-brand-accent text-xs font-bold uppercase tracking-wider mb-6 transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" /> Back to Dashboard
        </button>

        {checkingPayment ? (
          <div className="bg-[#1A1A1A] border border-brand-accent/30 max-w-lg mx-auto p-8 sm:p-10 rounded-2xl text-center space-y-5 shadow-2xl my-12 animate-fade-in">
            <Loader2 className="mx-auto h-14 w-14 text-brand-accent animate-spin" />
            <h2 className="font-heading text-2xl text-white">Verifying Transaction...</h2>
            <p className="text-[#A0A0A0] text-xs leading-relaxed">
              We are confirming your payment with Dodo Payments. You will be redirected to your stay dashboard automatically.
            </p>
          </div>
        ) : completed ? (
          <div className="bg-[#1A1A1A] border border-emerald-500/35 max-w-lg mx-auto p-8 sm:p-10 rounded-2xl text-center space-y-5 shadow-2xl my-12 animate-fade-in">
            <ShieldCheck className="mx-auto h-14 w-14 text-emerald-400" />
            <h2 className="font-heading text-2xl text-white">Reservation Confirmed</h2>
            <p className="text-[#A0A0A0] text-xs leading-relaxed">
              Your stay at <strong className="text-white">{resDetails.resortName}</strong> is officially confirmed. View your itinerary and pass in your dashboard.
            </p>
            <button
              type="button"
              onClick={() => router.push('/dashboard')}
              className="px-6 py-3 rounded-xl bg-brand-accent hover:bg-brand-accent-hover text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Open Guest Dashboard
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/8 pb-6">
              <div>
                <span className="inline-block px-3 py-1 bg-brand-accent/10 border border-brand-accent/25 text-brand-accent text-[10px] font-bold uppercase tracking-[0.2em] rounded-full mb-2">
                  256-Bit SSL Encrypted Checkout
                </span>
                <h1 className="text-3xl sm:text-4xl font-heading text-white tracking-tight">
                  Complete Reservation
                </h1>
              </div>

              <div className="flex items-center gap-2.5 text-xs text-[#C2BEB8] bg-[#1A1A1A] px-4 py-2.5 rounded-xl border border-white/8 w-fit">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Instant Confirmation &amp; 7-Day Refund Protection</span>
              </div>
            </div>

            <form
              onSubmit={handleDodoPayment}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
            >
              {/* Left Column */}
              <div className="lg:col-span-7 space-y-6">
                <div className="bg-[#1A1A1A] border border-white/8 p-5 sm:p-8 rounded-2xl space-y-5">
                  <div className="flex items-center gap-2.5 border-b border-white/8 pb-4">
                    <User className="w-4 h-4 text-brand-accent" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                      1. Guest Contact Details
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A] mb-1.5">
                        Full Name
                      </label>
                      <div className="flex items-center gap-2 bg-[#141414] border border-white/8 px-3.5 py-3 rounded-xl text-[#D6D3CE] text-xs font-medium">
                        <User className="w-3.5 h-3.5 text-[#73706B] shrink-0" />
                        <span className="truncate">{resDetails.guest.fullName}</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A] mb-1.5">
                        Email Address
                      </label>
                      <div className="flex items-center gap-2 bg-[#141414] border border-white/8 px-3.5 py-3 rounded-xl text-[#D6D3CE] text-xs font-medium overflow-hidden">
                        <Mail className="w-3.5 h-3.5 text-[#73706B] shrink-0" />
                        <span className="truncate">{resDetails.guest.email}</span>
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A] mb-1.5">
                        Contact Phone (For Arrival Transfers)
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-brand-accent absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="tel"
                          required
                          value={guestPhone}
                          onChange={(e) => setGuestPhone(e.target.value)}
                          placeholder="+1 (555) 019-2834"
                          className="w-full bg-[#141414] border border-white/10 focus:border-brand-accent focus:outline-none pl-10 pr-4 py-3 text-xs text-white placeholder-[#555] rounded-xl transition-colors"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-[#1A1A1A] border border-white/8 p-5 sm:p-8 rounded-2xl space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 pb-4">
                    <div className="flex items-center gap-2.5">
                      <CreditCard className="w-4 h-4 text-brand-accent" />
                      <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                        2. Dodo Payments Gateway
                      </h3>
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full">
                      Sandbox Ready
                    </span>
                  </div>

                  <p className="text-[#A0A0A0] text-xs leading-relaxed">
                    Proceeding opens an encrypted Dodo Payments checkout session supporting major credit cards, Apple Pay, and sandbox test cards.
                  </p>

                  <div className="grid grid-cols-3 gap-3 text-[11px] text-[#8A8A8A]">
                    <div className="bg-[#141414] border border-white/8 p-3 rounded-xl text-center">
                      <span className="block text-white font-semibold mb-0.5">Instant</span>
                      <span>Email Invoice</span>
                    </div>
                    <div className="bg-[#141414] border border-white/8 p-3 rounded-xl text-center">
                      <span className="block text-white font-semibold mb-0.5">7 Days</span>
                      <span>Free Cancel</span>
                    </div>
                    <div className="bg-[#141414] border border-white/8 p-3 rounded-xl text-center">
                      <span className="block text-white font-semibold mb-0.5">256-Bit</span>
                      <span>SSL Shield</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Receipt */}
              <div className="lg:col-span-5">
                <div className="bg-[#1A1A1A] border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
                  {resDetails.resortImage && (
                    <div className="relative h-48 w-full bg-[#141414]">
                      <SafeImage
                        src={resDetails.resortImage}
                        alt={resDetails.resortName}
                        fill
                        className="object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#1A1A1A] via-transparent to-transparent" />
                      <div className="absolute top-4 left-4">
                        <span className="bg-brand-accent text-white font-bold text-[10px] uppercase tracking-wider px-3 py-1 rounded-full">
                          {resDetails.roomTypeName}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="p-5 sm:p-7 space-y-5">
                    <div>
                      <h2 className="text-2xl font-heading text-white mb-1">
                        {resDetails.resortName}
                      </h2>
                      <div className="flex items-center gap-1.5 text-xs text-[#A0A0A0]">
                        <MapPin className="w-3.5 h-3.5 text-brand-accent shrink-0" />
                        <span>{resDetails.resortLocation}</span>
                      </div>
                    </div>

                    <div className="bg-[#141414] border border-white/8 rounded-xl p-4 space-y-3 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="flex items-center gap-1.5 text-[#8A8A8A]">
                          <Calendar className="w-3.5 h-3.5 text-brand-accent" /> Stay Dates
                        </span>
                        <span className="font-semibold text-white font-mono">
                          {checkInDate.toLocaleDateString()} – {checkOutDate.toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex justify-between items-center pt-2.5 border-t border-white/6">
                        <span className="flex items-center gap-1.5 text-[#8A8A8A]">
                          <Building className="w-3.5 h-3.5 text-brand-accent" /> Suite Unit
                        </span>
                        <span className="font-bold text-brand-accent font-mono">
                          Room {resDetails.roomNum}
                        </span>
                      </div>
                      <div className="flex justify-between items-center pt-2.5 border-t border-white/6">
                        <span className="flex items-center gap-1.5 text-[#8A8A8A]">
                          <Clock className="w-3.5 h-3.5 text-brand-accent" /> Duration
                        </span>
                        <span className="font-semibold text-white">
                          {nights} Night{nights > 1 ? 's' : ''}
                        </span>
                      </div>
                    </div>

                    {resDetails.services.length > 0 && (
                      <div className="space-y-2">
                        <span className="block text-[10px] uppercase tracking-wider font-bold text-[#8A8A8A]">
                          Add-On Services
                        </span>
                        <div className="space-y-2 text-xs bg-[#141414] p-3.5 rounded-xl border border-white/8">
                          {resDetails.services.map((svc) => (
                            <div key={svc.id} className="flex justify-between items-center">
                              <span className="flex items-center gap-1.5 text-[#D6D3CE]">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                {svc.name}
                              </span>
                              <span className="font-bold text-white font-mono">
                                ${svc.subtotal.toFixed(2)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="border-t border-white/8 pt-4 space-y-2.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[#8A8A8A]">
                          Suite Rate ({nights} night{nights > 1 ? 's' : ''})
                        </span>
                        <span className="font-semibold text-white font-mono">
                          ${staySubtotal.toFixed(2)}
                        </span>
                      </div>
                      {servicesSubtotal > 0 && (
                        <div className="flex justify-between">
                          <span className="text-[#8A8A8A]">Add-On Amenities</span>
                          <span className="font-semibold text-white font-mono">
                            ${servicesSubtotal.toFixed(2)}
                          </span>
                        </div>
                      )}
                      {taxes > 0 && (
                        <div className="flex justify-between">
                          <span className="text-[#8A8A8A]">Taxes &amp; Resort Fees</span>
                          <span className="font-semibold text-white font-mono">
                            ${taxes.toFixed(2)}
                          </span>
                        </div>
                      )}
                      <div className="border-t border-white/8 pt-4 flex justify-between items-center">
                        <div>
                          <span className="block text-xs uppercase font-bold tracking-wider text-[#A0A0A0]">
                            Total Due
                          </span>
                          <span className="text-[10px] text-[#73706B]">All taxes included</span>
                        </div>
                        <span className="text-2xl font-heading text-brand-accent font-mono">
                          ${grandTotal.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#141414] border border-white/8 space-y-1 text-[10px] text-[#A0A0A0]">
                      <div className="flex items-center gap-1.5 font-bold text-brand-accent uppercase tracking-wider">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        <span>Cancellation Protection</span>
                      </div>
                      <p>&ge; 7d prior: 100% refund &bull; 3–7d: 95% &bull; &lt; 72h: 90%</p>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full bg-brand-accent hover:bg-brand-accent-hover text-white font-bold uppercase tracking-wider py-4 rounded-xl text-xs transition-all shadow-lg cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" /> Redirecting to Gateway...
                        </>
                      ) : (
                        <>
                          <Lock className="w-4 h-4" /> Pay ${grandTotal.toFixed(2)} via Dodo
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#141414] flex items-center justify-center">
          <Loader2 className="h-8 w-8 text-brand-accent animate-spin" />
        </div>
      }
    >
      <CheckoutPageContent />
    </Suspense>
  );
}
