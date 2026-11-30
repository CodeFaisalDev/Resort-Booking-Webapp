'use client';
import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  Star,
  MapPin,
  ArrowLeft,
  Calendar,
  Users,
  Check,
  ArrowRight,
  ShieldAlert,
  Loader2,
  Info,
  Clock,
  Heart,
} from 'lucide-react';
import SafeImage from '@/components/SafeImage';

interface RoomType {
  id: string;
  name: string;
  description: string;
  basePrice: number | string;
  maxOccupency: number;
}

interface Room {
  id: string;
  roomNum: string;
  floor: string;
  status: string;
  roomType: RoomType;
}

interface Resort {
  id: string;
  name: string;
  description: string;
  location: string;
  latitude: number;
  longitude: number;
  rating: number;
  images: string[];
  rooms: Room[];
}

interface Service {
  id: string;
  name: string;
  category: string;
  price: number | string;
}

interface ResortDetailsClientProps {
  resort: Resort;
  services: Service[];
  initialRoomTypeId?: string;
  initialCheckIn?: string;
  initialCheckOut?: string;
  initialGuests?: string;
}

export default function ResortDetailsClient({
  resort,
  services,
  initialRoomTypeId,
  initialCheckIn,
  initialCheckOut,
  initialGuests,
}: ResortDetailsClientProps) {
  const router = useRouter();
  const { data: session } = useSession();

  const availableRoomTypes = useMemo(() => {
    const map = new Map<string, RoomType>();
    resort.rooms.forEach((r) => {
      if (!map.has(r.roomType.id)) map.set(r.roomType.id, r.roomType);
    });
    return Array.from(map.values());
  }, [resort.rooms]);

  const [selectedRoomTypeId, setSelectedRoomTypeId] = useState<string>(() => {
    if (initialRoomTypeId && availableRoomTypes.some((t) => t.id === initialRoomTypeId)) {
      return initialRoomTypeId;
    }
    return availableRoomTypes.length > 0 ? availableRoomTypes[0].id : '';
  });
  const [isFavorited, setIsFavorited] = useState(false);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  useEffect(() => {
    async function checkFavorite() {
      try {
        const res = await fetch('/api/favorites');
        if (res.ok) {
          const data = await res.json();
          if (data.favoriteIds && data.favoriteIds.includes(resort.id)) {
            setIsFavorited(true);
          }
        }
      } catch (e) {
        console.error(e);
      }
    }
    if (session) checkFavorite();
  }, [session, resort.id]);

  const toggleFavorite = async () => {
    if (!session) {
      router.push('/login?callbackUrl=' + encodeURIComponent(window.location.pathname));
      return;
    }

    setIsFavorited((prev) => !prev);
    try {
      const res = await fetch('/api/favorites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resortId: resort.id }),
      });
      const data = await res.json();
      if (!res.ok && data.loginRequired) {
        router.push('/login?callbackUrl=' + encodeURIComponent(window.location.pathname));
      } else if (data.favoriteIds) {
        setIsFavorited(data.favoriteIds.includes(resort.id));
      }
    } catch (e) {
      console.error('Error toggling favorite:', e);
    }
  };

  const getTodayStr = () => new Date().toISOString().split('T')[0];
  const addDaysToStr = (baseDateStr: string, daysToAdd: number) => {
    const d = baseDateStr ? new Date(baseDateStr) : new Date();
    d.setDate(d.getDate() + daysToAdd);
    return d.toISOString().split('T')[0];
  };

  const [checkIn, setCheckIn] = useState(initialCheckIn || getTodayStr());
  const [checkOut, setCheckOut] = useState(
    initialCheckOut || addDaysToStr(initialCheckIn || getTodayStr(), 3)
  );
  const [numGuests, setNumGuests] = useState(initialGuests || '2');
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { nights, basePriceTotal, servicesTotal, grandTotal } = useMemo(() => {
    if (!checkIn || !checkOut) return { nights: 0, basePriceTotal: 0, servicesTotal: 0, grandTotal: 0 };
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    if (start >= end) return { nights: 0, basePriceTotal: 0, servicesTotal: 0, grandTotal: 0 };

    const diff = Math.abs(end.getTime() - start.getTime());
    const calcNights = Math.ceil(diff / (1000 * 60 * 60 * 24));
    const selectedType = availableRoomTypes.find((t) => t.id === selectedRoomTypeId);
    const basePrice = selectedType ? Number(selectedType.basePrice) : 0;
    const baseSum = basePrice * calcNights;
    let servSum = 0;
    services.forEach((s) => {
      if (selectedServices.includes(s.id)) {
        servSum += Number(s.price) * calcNights;
      }
    });
    return {
      nights: calcNights,
      basePriceTotal: baseSum,
      servicesTotal: servSum,
      grandTotal: baseSum + servSum,
    };
  }, [checkIn, checkOut, selectedRoomTypeId, selectedServices, availableRoomTypes, services]);

  const selectedRoomType = availableRoomTypes.find((t) => t.id === selectedRoomTypeId);
  const maxAllowedGuests = selectedRoomType?.maxOccupency || 10;

  const handleNightsChange = (newNights: number) => {
    const baseStart = checkIn || getTodayStr();
    if (!checkIn) setCheckIn(baseStart);
    setCheckOut(addDaysToStr(baseStart, newNights));
  };

  const handleCheckInChange = (newIn: string) => {
    setCheckIn(newIn);
    const currentNights = nights > 0 ? nights : 3;
    setCheckOut(addDaysToStr(newIn, currentNights));
  };

  const handleServiceToggle = (id: string) => {
    setSelectedServices((prev) =>
      prev.includes(id) ? prev.filter((sid) => sid !== id) : [...prev, id]
    );
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!session) {
      router.push('/login?callbackUrl=' + encodeURIComponent(window.location.pathname));
      return;
    }

    if ((session.user as { type?: string }).type !== 'guest') {
      setError('Staff accounts cannot place guest room reservations.');
      return;
    }

    if (nights <= 0) {
      setError('Please select valid check-in and check-out dates.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomTypeId: selectedRoomTypeId,
          checkIn,
          checkOut,
          numGuests,
          serviceIds: selectedServices,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed creating draft reservation.');
      } else {
        router.push(`/checkout/${data.reservationId}`);
      }
    } catch {
      setError('An unexpected connection error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const images =
    resort.images && resort.images.length > 0
      ? resort.images
      : ['https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&q=80&w=1200'];

  return (
    <div className="mx-auto max-w-7xl px-4 pt-24 sm:pt-28 pb-24 sm:px-6 lg:px-8 space-y-8 sm:space-y-10 animate-fade-in relative z-10 text-[#E5E5E5] overflow-x-clip w-full">
      <button
        type="button"
        onClick={() => router.push('/book')}
        className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#A0A0A0] hover:text-white transition-colors cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4 text-brand-accent" />
        <span>Return to Map &amp; Listings</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
        {/* Left Column */}
        <div className="lg:col-span-7 space-y-6 sm:space-y-8">
          <div className="relative rounded-2xl overflow-hidden aspect-[16/10] bg-[#141414] border border-white/10 shadow-2xl">
            <SafeImage
              src={images[activeImageIdx]}
              alt={resort.name}
              fill
              priority
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141414]/80 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5 flex gap-2 z-20">
              {images.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`View image ${idx + 1}`}
                  onClick={() => setActiveImageIdx(idx)}
                  className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                    idx === activeImageIdx
                      ? 'w-7 bg-brand-accent'
                      : 'w-2 bg-white/45 hover:bg-white'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-3">
            {images.slice(0, 4).map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveImageIdx(idx)}
                className={`relative rounded-xl overflow-hidden aspect-[4/3] cursor-pointer border-2 transition-all ${
                  idx === activeImageIdx
                    ? 'border-brand-accent'
                    : 'border-white/8 opacity-65 hover:opacity-100'
                }`}
              >
                <SafeImage
                  src={img}
                  alt={`${resort.name} detail ${idx + 1}`}
                  fill
                  className="object-cover"
                />
              </button>
            ))}
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="font-heading text-3xl sm:text-4xl font-normal text-white">
                  {resort.name}
                </h1>
                <div className="flex items-center gap-1.5 text-xs text-brand-accent mt-2 font-semibold uppercase tracking-wider">
                  <MapPin className="h-4 w-4 shrink-0" />
                  <span>{resort.location}</span>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={toggleFavorite}
                  aria-label={isFavorited ? 'Remove from favorites' : 'Save to favorites'}
                  className={`p-3 rounded-xl border transition-all cursor-pointer ${
                    isFavorited
                      ? 'bg-brand-accent/15 border-brand-accent text-brand-accent'
                      : 'bg-[#1A1A1A] border-white/10 text-[#A0A0A0] hover:text-white'
                  }`}
                >
                  <Heart className={`h-4.5 w-4.5 ${isFavorited ? 'fill-brand-accent' : ''}`} />
                </button>
                <div className="bg-[#1A1A1A] border border-brand-accent/25 rounded-xl px-3.5 py-2.5 flex items-center gap-1.5">
                  <Star className="h-4 w-4 fill-brand-accent text-brand-accent" />
                  <span className="font-bold text-brand-accent text-sm font-mono">
                    {resort.rating.toFixed(1)}
                  </span>
                </div>
              </div>
            </div>

            <p className="text-[#A0A0A0] text-sm leading-relaxed pt-4 border-t border-white/8">
              {resort.description}
            </p>
          </div>

          {/* Room Classes */}
          <div className="space-y-4 pt-2">
            <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-brand-accent">
              Select Room Category
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {availableRoomTypes.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedRoomTypeId(t.id)}
                  className={`text-left p-5 rounded-2xl border transition-all duration-200 flex flex-col justify-between min-h-[172px] cursor-pointer ${
                    selectedRoomTypeId === t.id
                      ? 'border-brand-accent bg-brand-accent/10 shadow-lg shadow-brand-accent/5'
                      : 'border-white/8 bg-[#1A1A1A] hover:border-white/20'
                  }`}
                >
                  <div className="w-full">
                    <div className="flex justify-between items-start gap-2">
                      <span className="font-heading text-lg text-white">{t.name}</span>
                      <span className="text-[10px] bg-[#141414] text-[#A0A0A0] border border-white/10 px-2 py-0.5 rounded font-semibold uppercase shrink-0">
                        Max {t.maxOccupency}
                      </span>
                    </div>
                    <p className="text-xs text-[#8A8A8A] mt-2 line-clamp-3 leading-relaxed">
                      {t.description}
                    </p>
                  </div>
                  <div className="flex items-baseline justify-between w-full pt-4 mt-4 border-t border-white/8">
                    <span className="text-[10px] text-[#8A8A8A] uppercase font-bold">
                      Nightly Rate
                    </span>
                    <span className="text-brand-accent font-bold text-lg font-mono">
                      ${Number(t.basePrice).toFixed(0)}
                      <span className="text-[10px] text-[#8A8A8A] font-sans"> / night</span>
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column (Sticky Booking Engine) */}
        <div className="lg:col-span-5">
          <div className="bg-[#1A1A1A] p-5 sm:p-8 rounded-2xl space-y-6 lg:sticky lg:top-24 shadow-2xl border border-white/10 relative overflow-hidden">
            <div className="absolute -top-20 -right-20 w-44 h-44 bg-brand-accent/10 rounded-full blur-3xl pointer-events-none" />

            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="h-2 w-2 rounded-full bg-brand-accent animate-pulse" />
                <span className="text-[10px] text-brand-accent font-mono font-bold uppercase tracking-widest">
                  Reservation Engine
                </span>
              </div>
              <h2 className="font-heading text-2xl sm:text-3xl font-normal text-white">
                Configure Your Stay
              </h2>
              <span className="text-[11px] text-[#8A8A8A] block mt-1">
                Instant suite hold &amp; itemized invoice estimate
              </span>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-950/50 border border-rose-500/30 p-3.5 text-xs text-rose-300 flex items-center gap-2.5 font-medium">
                <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleBookingSubmit} className="space-y-5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A] mb-1.5">
                    Check-In Date
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-brand-accent pointer-events-none" />
                    <input
                      type="date"
                      required
                      min={getTodayStr()}
                      value={checkIn}
                      onChange={(e) => handleCheckInChange(e.target.value)}
                      className="w-full rounded-xl bg-white/[0.03] border border-white/10 py-3 pl-10 pr-3 text-white text-xs outline-none focus:border-brand-accent"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A] mb-1.5">
                    Check-Out Date
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-brand-accent pointer-events-none" />
                    <input
                      type="date"
                      required
                      min={addDaysToStr(checkIn, 1)}
                      value={checkOut}
                      onChange={(e) => setCheckOut(e.target.value)}
                      className="w-full rounded-xl bg-white/[0.03] border border-white/10 py-3 pl-10 pr-3 text-white text-xs outline-none focus:border-brand-accent"
                    />
                  </div>
                </div>
              </div>

              {/* Stay Duration Stepper */}
              <div className="flex items-center justify-between bg-white/[0.03] border border-white/10 rounded-xl p-3.5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-brand-accent/10 border border-brand-accent/20 flex items-center justify-center text-brand-accent shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="block text-white font-semibold text-xs">
                      {nights > 0 ? `${nights} Night${nights > 1 ? 's' : ''}` : '1 Night'}
                    </span>
                    <span className="text-[10px] text-[#8A8A8A]">Stay duration</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 bg-[#141414] border border-white/8 rounded-lg p-1">
                  <button
                    type="button"
                    onClick={() => handleNightsChange(Math.max(1, (nights || 1) - 1))}
                    disabled={(nights || 1) <= 1}
                    className="w-7 h-7 rounded-md bg-white/5 hover:bg-brand-accent text-white font-bold flex items-center justify-center transition-colors cursor-pointer disabled:opacity-30"
                  >
                    -
                  </button>
                  <span className="w-7 text-center font-bold text-brand-accent font-mono">
                    {nights || 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleNightsChange((nights || 1) + 1)}
                    className="w-7 h-7 rounded-md bg-white/5 hover:bg-brand-accent text-white font-bold flex items-center justify-center transition-colors cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Guests Stepper */}
              <div className="flex items-center justify-between bg-white/[0.03] border border-white/10 rounded-xl p-3.5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-brand-accent/10 border border-brand-accent/20 flex items-center justify-center text-brand-accent shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="block text-white font-semibold text-xs">
                      {numGuests} {Number(numGuests) === 1 ? 'Guest' : 'Guests'}
                    </span>
                    <span className="text-[10px] text-[#8A8A8A]">
                      Suite limit: {maxAllowedGuests} guests
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 bg-[#141414] border border-white/8 rounded-lg p-1">
                  <button
                    type="button"
                    onClick={() => setNumGuests((prev) => String(Math.max(1, Number(prev) - 1)))}
                    disabled={Number(numGuests) <= 1}
                    className="w-7 h-7 rounded-md bg-white/5 hover:bg-brand-accent text-white font-bold flex items-center justify-center transition-colors cursor-pointer disabled:opacity-30"
                  >
                    -
                  </button>
                  <span className="w-7 text-center font-bold text-white font-mono">{numGuests}</span>
                  <button
                    type="button"
                    disabled={Number(numGuests) >= maxAllowedGuests}
                    onClick={() =>
                      setNumGuests((prev) => String(Math.min(maxAllowedGuests, Number(prev) + 1)))
                    }
                    className="w-7 h-7 rounded-md bg-white/5 hover:bg-brand-accent text-white font-bold flex items-center justify-center transition-colors cursor-pointer disabled:opacity-30"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Add-On Services */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A]">
                    Curated Add-On Services
                  </span>
                  {selectedServices.length > 0 && (
                    <span className="text-[10px] text-brand-accent font-bold uppercase">
                      {selectedServices.length} Selected
                    </span>
                  )}
                </div>
                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                  {services.map((s) => {
                    const isChecked = selectedServices.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleServiceToggle(s.id)}
                        className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between cursor-pointer ${
                          isChecked
                            ? 'border-brand-accent bg-brand-accent/10'
                            : 'border-white/8 bg-white/[0.02] hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-all ${
                              isChecked
                                ? 'bg-brand-accent border-brand-accent text-white'
                                : 'border-white/25 bg-white/5'
                            }`}
                          >
                            {isChecked && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                          </div>
                          <div className="min-w-0">
                            <span className="block font-semibold text-white text-xs truncate">
                              {s.name}
                            </span>
                            <span className="text-[10px] text-[#8A8A8A] uppercase tracking-wider">
                              {s.category}
                            </span>
                          </div>
                        </div>
                        <div className="text-right shrink-0 ml-2">
                          <span className="text-brand-accent font-bold text-xs font-mono block">
                            +${Number(s.price).toFixed(0)}
                          </span>
                          <span className="text-[9px] text-[#8A8A8A] uppercase">/ night</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {nights > 0 && (
                <div className="rounded-xl bg-[#141414] border border-brand-accent/25 p-4 space-y-2.5">
                  <h4 className="font-bold text-[10px] text-brand-accent uppercase tracking-wider flex items-center gap-1.5">
                    <Info className="h-3.5 w-3.5" />
                    <span>Invoice Estimate</span>
                  </h4>
                  <div className="flex justify-between text-[#A0A0A0]">
                    <span>
                      Suite ({nights} night{nights > 1 ? 's' : ''})
                    </span>
                    <span className="font-bold text-white font-mono">
                      ${basePriceTotal.toFixed(2)}
                    </span>
                  </div>
                  {servicesTotal > 0 && (
                    <div className="flex justify-between text-[#A0A0A0]">
                      <span>Add-On Services</span>
                      <span className="font-bold text-white font-mono">
                        ${servicesTotal.toFixed(2)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2.5 border-t border-white/10 text-sm">
                    <span className="font-semibold text-white">Estimated Total</span>
                    <span className="font-bold text-brand-accent font-mono">
                      ${grandTotal.toFixed(2)}
                    </span>
                  </div>
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-[#141414]/80 border border-white/8 space-y-1.5 text-[11px] text-[#A0A0A0]">
                <div className="flex items-center gap-1.5 font-bold text-brand-accent uppercase tracking-wider text-[10px]">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  <span>Tiered Cancellation Guarantee</span>
                </div>
                <p>&ge; 7 days prior: 100% refund &bull; 3–7 days: 95% &bull; &lt; 72h: 90%</p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-brand-accent hover:bg-brand-accent-hover py-4 font-bold uppercase tracking-widest text-white transition-all shadow-lg flex items-center justify-center gap-2 text-xs cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Securing Suite...</span>
                  </>
                ) : (
                  <>
                    <span>Proceed to Checkout</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
