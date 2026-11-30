'use client';
import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import SafeImage from '@/components/SafeImage';

const SanctuaryMap = dynamic(() => import('@/components/ResortMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[340px] bg-[#0D0D0D] rounded-2xl border border-white/10 flex items-center justify-center text-xs uppercase tracking-widest text-brand-accent animate-pulse">
      Loading Sanctuary Map...
    </div>
  ),
});
import {
  Star,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Users,
  CheckCircle2,
  Sparkles,
  MessageSquarePlus,
  Send,
  ShieldCheck,
  Coffee,
  Wifi,
  Wind,
  Palmtree,
  Waves,
  AlertCircle,
  Loader2,
  ArrowRight,
  Heart,
  X,
} from 'lucide-react';

interface RoomType {
  id: string;
  name: string;
  description: string;
  basePrice: number;
  maxOccupency: number;
}

interface Room {
  id: string;
  roomNum: string;
  floor: string;
  status: string;
  roomType: RoomType;
}

interface Review {
  id: string;
  rating: number;
  title: string;
  comment: string;
  createdAt: string;
  guestName: string;
  guestNationality: string;
}

interface ResortDetails {
  id: string;
  name: string;
  location: string;
  latitude: number;
  longitude: number;
  description: string;
  rating: number;
  images: string[];
  rooms: Room[];
  reviews: Review[];
}

export default function PublicResortDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const resortId = params.id as string;

  const [resort, setResort] = useState<ResortDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeImgIndex, setActiveImgIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [isFavorited, setIsFavorited] = useState(false);

  // Review Form States
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [newRating, setNewRating] = useState(5);
  const [newTitle, setNewTitle] = useState('');
  const [newComment, setNewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewMsg, setReviewMsg] = useState('');

  const reloadResortDetails = async () => {
    try {
      const res = await fetch(`/api/resorts/${resortId}`);
      const data = await res.json();
      if (res.ok) {
        setResort(data.resort);
      } else {
        setError(data.error || 'Failed to load resort details.');
      }
    } catch {
      setError('Network error loading resort.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!resortId) return;
    let active = true;
    const load = async () => {
      try {
        const res = await fetch(`/api/resorts/${resortId}`);
        const data = await res.json();
        if (!active) return;
        if (res.ok) {
          setResort(data.resort);
        } else {
          setError(data.error || 'Failed to load resort details.');
        }
      } catch {
        if (active) setError('Network error loading resort.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [resortId]);

  useEffect(() => {
    async function checkFav() {
      try {
        const res = await fetch('/api/favorites');
        if (res.ok) {
          const data = await res.json();
          if (data.favoriteIds?.includes(resortId)) {
            setIsFavorited(true);
          }
        }
      } catch {
        // ignore
      }
    }
    if (session && resortId) checkFav();
  }, [session, resortId]);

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
        body: JSON.stringify({ resortId }),
      });
      const data = await res.json();
      if (res.ok && data.favoriteIds) {
        setIsFavorited(data.favoriteIds.includes(resortId));
      }
    } catch {
      // ignore
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) {
      router.push('/login?callbackUrl=' + encodeURIComponent(window.location.pathname));
      return;
    }

    setReviewSubmitting(true);
    setReviewMsg('');

    try {
      const res = await fetch(`/api/resorts/${resortId}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating: newRating,
          title: newTitle,
          comment: newComment,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setReviewMsg('Thank you! Your review has been published.');
        setNewTitle('');
        setNewComment('');
        setTimeout(() => {
          setShowReviewModal(false);
          setReviewMsg('');
          void reloadResortDetails();
        }, 1200);
      } else {
        setReviewMsg(data.error || 'Failed to post review.');
      }
    } catch {
      setReviewMsg('Error submitting review.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#141414] text-white flex flex-col justify-center items-center gap-4 py-32 px-4">
        <Loader2 className="w-9 h-9 text-brand-accent animate-spin" />
        <p className="text-[#8A8A8A] font-mono text-xs uppercase tracking-widest">
          Loading Sanctuary Details...
        </p>
      </div>
    );
  }

  if (error || !resort) {
    return (
      <div className="min-h-screen bg-[#141414] text-white flex flex-col justify-center items-center gap-4 py-32 px-4 text-center">
        <AlertCircle className="w-12 h-12 text-rose-400" />
        <h2 className="text-2xl font-heading text-white">Resort Not Found</h2>
        <p className="text-[#A0A0A0] max-w-md text-sm">
          {error || 'The requested resort destination is unavailable.'}
        </p>
        <button
          type="button"
          onClick={() => router.push('/resorts')}
          className="mt-4 px-6 py-3 bg-brand-accent hover:bg-brand-accent-hover text-white font-bold uppercase tracking-wider text-xs rounded-xl transition-all cursor-pointer"
        >
          Explore All Resorts
        </button>
      </div>
    );
  }

  const images =
    resort.images && resort.images.length > 0
      ? resort.images
      : ['https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&q=80&w=1200'];

  const roomTypesMap: Record<string, { type: RoomType; rooms: Room[] }> = {};
  resort.rooms.forEach((r) => {
    if (!roomTypesMap[r.roomType.id]) {
      roomTypesMap[r.roomType.id] = { type: r.roomType, rooms: [] };
    }
    roomTypesMap[r.roomType.id].rooms.push(r);
  });
  const uniqueRoomTypes = Object.values(roomTypesMap);
  const startingPrice = uniqueRoomTypes.length
    ? Math.min(...uniqueRoomTypes.map((u) => Number(u.type.basePrice)))
    : 450;

  return (
    <div className="min-h-screen bg-[#141414] text-[#E5E5E5] overflow-x-clip w-full">
      <main className="pt-24 sm:pt-28 pb-24 px-4 sm:px-8 max-w-7xl mx-auto">
        <button
          type="button"
          onClick={() => router.push('/resorts')}
          className="inline-flex items-center gap-2 text-[#A0A0A0] hover:text-brand-accent text-xs font-bold uppercase tracking-wider mb-6 transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" /> Back to Collection
        </button>

        {/* Hero Title & Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 border-b border-white/8 pb-8">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-3 py-1 bg-brand-accent/10 border border-brand-accent/25 text-brand-accent text-[10px] font-bold uppercase tracking-[0.2em] rounded-full">
                Signature Destination
              </span>
              <div className="flex items-center gap-1.5 bg-[#1A1A1A] border border-white/10 px-3 py-1 rounded-full text-brand-accent text-xs font-bold font-mono">
                <Star className="w-3.5 h-3.5 fill-brand-accent text-brand-accent" />
                <span>{resort.rating.toFixed(1)}</span>
                <span className="text-[#8A8A8A] text-[10px] font-sans">
                  ({resort.reviews?.length || 0} reviews)
                </span>
              </div>
            </div>
            <h1 className="text-3xl sm:text-5xl font-heading font-normal tracking-tight text-white">
              {resort.name}
            </h1>
            <p className="flex items-center gap-2 text-[#A0A0A0] text-sm">
              <MapPin className="w-4 h-4 text-brand-accent shrink-0" /> {resort.location}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleFavorite}
              aria-label="Save to favorites"
              className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                isFavorited
                  ? 'bg-brand-accent/15 border-brand-accent text-brand-accent'
                  : 'bg-[#1A1A1A] border-white/12 text-[#A0A0A0] hover:text-white'
              }`}
            >
              <Heart className={`w-4 h-4 ${isFavorited ? 'fill-brand-accent' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => router.push(`/book/${resort.id}`)}
              className="bg-brand-accent hover:bg-brand-accent-hover text-white px-7 py-3.5 rounded-xl font-bold uppercase tracking-wider text-xs flex items-center gap-2 shadow-lg transition-all cursor-pointer"
            >
              <span>Reserve Your Stay</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Photo Gallery */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-14">
          <div
            onClick={() => setLightboxOpen(true)}
            className="lg:col-span-2 relative h-[320px] sm:h-[460px] rounded-2xl overflow-hidden border border-white/10 group cursor-zoom-in"
          >
            <SafeImage
              src={images[activeImgIndex]}
              alt={resort.name}
              fill
              priority
              className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0D0D0D]/70 via-transparent to-transparent" />

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous gallery photo"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImgIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
                  }}
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#141414]/80 backdrop-blur-md border border-white/15 text-white flex items-center justify-center hover:bg-brand-accent transition-all cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  aria-label="Next gallery photo"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImgIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
                  }}
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#141414]/80 backdrop-blur-md border border-white/15 text-white flex items-center justify-center hover:bg-brand-accent transition-all cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          <div className="grid grid-cols-3 lg:grid-cols-1 gap-3 sm:gap-4">
            {images.slice(0, 3).map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveImgIndex(idx)}
                className={`relative h-[95px] sm:h-[142px] rounded-xl overflow-hidden cursor-pointer border transition-all ${
                  activeImgIndex === idx
                    ? 'border-brand-accent ring-2 ring-brand-accent/30'
                    : 'border-white/10 opacity-70 hover:opacity-100'
                }`}
              >
                <SafeImage src={img} alt={`${resort.name} view ${idx + 1}`} fill className="object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* Overview & Quick Booking Card */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 lg:gap-12 mb-16">
          <div className="lg:col-span-2 space-y-8">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-brand-accent block mb-2">
                THE SANCTUARY
              </span>
              <h2 className="text-2xl font-heading text-white mb-4">Property Overview</h2>
              <p className="text-[#C2BEB8] leading-relaxed text-sm sm:text-base whitespace-pre-line">
                {resort.description}
              </p>
            </div>

            <div className="border-t border-white/8 pt-8">
              <h3 className="text-xl font-heading text-white mb-5">Signature Inclusions</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                {[
                  { icon: Waves, label: 'Infinity Ocean Pool' },
                  { icon: Palmtree, label: 'Private Beach Access' },
                  { icon: Coffee, label: 'Artisan Breakfast' },
                  { icon: Wifi, label: 'Fiber Wi-Fi' },
                  { icon: Wind, label: 'Wellness & Spa' },
                  { icon: ShieldCheck, label: '24/7 Concierge' },
                ].map(({ icon: Icon, label }) => (
                  <div
                    key={label}
                    className="flex items-center gap-3 bg-[#1A1A1A] border border-white/8 p-3.5 rounded-xl"
                  >
                    <Icon className="w-4.5 h-4.5 text-brand-accent shrink-0" />
                    <span className="text-xs font-medium text-[#E5E5E5]">{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sticky Booking Summary */}
          <div className="bg-[#1A1A1A] border border-white/10 rounded-2xl p-6 sm:p-8 h-fit space-y-6 lg:sticky lg:top-24 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/8 pb-4">
              <div>
                <span className="text-[10px] uppercase font-bold text-[#8A8A8A] tracking-widest">
                  Starting From
                </span>
                <p className="text-3xl font-heading text-brand-accent mt-1">
                  ${startingPrice}{' '}
                  <span className="text-xs font-sans text-[#8A8A8A] font-normal">/ night</span>
                </p>
              </div>
              <div className="flex items-center gap-1 text-brand-accent text-xs font-bold bg-brand-accent/10 px-3 py-1.5 rounded-lg border border-brand-accent/25 font-mono">
                <Star className="w-3.5 h-3.5 fill-brand-accent" />
                <span>{resort.rating.toFixed(1)}</span>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between py-2 border-b border-white/6">
                <span className="text-[#8A8A8A]">Suite Categories</span>
                <span className="font-semibold text-white">{uniqueRoomTypes.length} Classes</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-white/6">
                <span className="text-[#8A8A8A]">Property Capacity</span>
                <span className="font-semibold text-white">{resort.rooms.length} Units</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-[#8A8A8A]">Refund Protection</span>
                <span className="font-semibold text-emerald-400">Free Cancel (7d prior)</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => router.push(`/book/${resort.id}`)}
              className="w-full bg-brand-accent hover:bg-brand-accent-hover text-white font-bold uppercase tracking-wider py-4 rounded-xl text-xs transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <span>Configure Dates &amp; Suite</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <p className="text-[11px] text-[#8A8A8A] text-center">
              Select dates and add-on experiences before checkout.
            </p>
          </div>
        </div>

        {/* Sanctuary Interactive Atlas */}
        <section className="mb-16 border-t border-white/8 pt-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-brand-accent block mb-2">
                GEOGRAPHIC SANCTUARY ATLAS
              </span>
              <h2 className="text-2xl sm:text-3xl font-heading text-white">
                Location &amp; Coordinates
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[11px] font-mono text-[#A0A0A0] bg-[#1A1A1A] border border-white/10 px-3 py-2 rounded-xl">
                {Number(resort.latitude || 0).toFixed(4)}&deg;,{' '}
                {Number(resort.longitude || 0).toFixed(4)}&deg;
              </span>
              <button
                type="button"
                onClick={() => router.push('/book?view=map')}
                className="text-[11px] font-bold uppercase tracking-wider text-brand-accent hover:text-white border border-brand-accent/35 hover:border-brand-accent px-4 py-2 rounded-xl transition-colors cursor-pointer"
              >
                Open Full Stays Map &rarr;
              </button>
            </div>
          </div>

          <div className="h-[340px] sm:h-[400px] w-full">
            <SanctuaryMap
              resorts={[resort]}
              selectedResortId={resort.id}
              singleMode
              minHeight={340}
            />
          </div>
        </section>

        {/* Suites Showcase */}
        <section className="mb-16 border-t border-white/8 pt-12">
          <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-brand-accent block mb-2">
            ACCOMMODATIONS
          </span>
          <h2 className="text-2xl sm:text-3xl font-heading text-white mb-2">
            Available Suites &amp; Villas
          </h2>
          <p className="text-[#8A8A8A] text-xs sm:text-sm mb-8">
            Choose a suite category to launch the instant reservation configurator
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {uniqueRoomTypes.map(({ type, rooms }) => {
              const availableRoomsCount = rooms.filter((r) => r.status === 'AVAILABLE').length;
              return (
                <div
                  key={type.id}
                  className="bg-[#1A1A1A] border border-white/8 rounded-2xl p-6 flex flex-col justify-between hover:border-brand-accent/40 transition-all"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <h3 className="text-xl font-heading text-white">{type.name}</h3>
                      <span className="px-3 py-1 bg-brand-accent/10 border border-brand-accent/25 text-brand-accent font-mono font-bold text-xs rounded-lg">
                        ${Number(type.basePrice).toFixed(0)} / night
                      </span>
                    </div>
                    <p className="text-[#A0A0A0] text-xs leading-relaxed mb-6">
                      {type.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-[#D6D3CE] mb-6">
                      <span className="flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-brand-accent" /> Max {type.maxOccupency} Guests
                      </span>
                      <span className="flex items-center gap-1.5 text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" /> {availableRoomsCount} Available
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => router.push(`/book/${resort.id}?roomType=${type.id}`)}
                    className="w-full py-3 bg-white/[0.06] hover:bg-brand-accent text-white font-bold uppercase tracking-wider text-xs rounded-xl transition-all cursor-pointer text-center"
                  >
                    Select {type.name}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Guest Reviews */}
        <section className="border-t border-white/8 pt-12">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-heading text-white mb-1">
                Guest Experiences &amp; Reviews
              </h2>
              <p className="text-[#8A8A8A] text-xs sm:text-sm">
                Authentic stays verified by bookme.com guests
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                if (!session) {
                  router.push('/login?callbackUrl=' + encodeURIComponent(window.location.pathname));
                } else {
                  setShowReviewModal(true);
                }
              }}
              className="bg-[#1A1A1A] border border-brand-accent/40 hover:border-brand-accent text-brand-accent hover:text-white px-5 py-3 rounded-xl font-bold uppercase tracking-wider text-xs flex items-center gap-2 transition-all cursor-pointer w-fit"
            >
              <MessageSquarePlus className="w-4 h-4" /> Write a Review
            </button>
          </div>

          <div className="bg-[#1A1A1A] border border-white/8 rounded-2xl p-6 sm:p-8 mb-8 flex flex-col md:flex-row items-center gap-8">
            <div className="flex flex-col items-center justify-center p-6 bg-[#141414] border border-white/8 rounded-xl text-center min-w-[190px] w-full md:w-auto">
              <span className="text-5xl font-heading text-brand-accent mb-2">
                {resort.rating.toFixed(1)}
              </span>
              <div className="flex items-center gap-1 mb-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-4 h-4 ${
                      star <= Math.round(resort.rating)
                        ? 'fill-brand-accent text-brand-accent'
                        : 'text-[#333]'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs text-[#8A8A8A] font-mono">
                {resort.reviews?.length || 0} verified reviews
              </span>
            </div>

            <div className="flex-1 w-full space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#8A8A8A]">
                Hospitality Benchmarks
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {[
                  { label: 'Housekeeping & Cleanliness', score: '5.0 / 5.0' },
                  { label: 'Concierge Hospitality', score: '4.9 / 5.0' },
                  { label: 'Location & Privacy', score: '5.0 / 5.0' },
                  { label: 'Dining & Wellness', score: '4.8 / 5.0' },
                ].map((metric) => (
                  <div
                    key={metric.label}
                    className="flex items-center justify-between p-3 bg-[#141414] rounded-xl border border-white/6"
                  >
                    <span className="text-[#A0A0A0]">{metric.label}</span>
                    <span className="font-bold text-brand-accent font-mono">{metric.score}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {resort.reviews && resort.reviews.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {resort.reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-[#1A1A1A] border border-white/8 rounded-2xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-brand-accent/15 border border-brand-accent/30 text-brand-accent font-bold flex items-center justify-center text-sm font-mono">
                          {rev.guestName?.[0] || 'G'}
                        </div>
                        <div>
                          <h4 className="text-sm font-semibold text-white">{rev.guestName}</h4>
                          <span className="text-[11px] text-[#8A8A8A]">
                            {rev.guestNationality || 'Verified Guest'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 bg-[#141414] px-2.5 py-1 rounded-full border border-white/8">
                        {[1, 2, 3, 4, 5].map((st) => (
                          <Star
                            key={st}
                            className={`w-3 h-3 ${
                              st <= rev.rating
                                ? 'fill-brand-accent text-brand-accent'
                                : 'text-[#333]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <h5 className="text-base font-heading text-white mb-2">{rev.title}</h5>
                    <p className="text-[#A0A0A0] text-xs sm:text-sm leading-relaxed">
                      {rev.comment}
                    </p>
                  </div>
                  <div className="mt-4 pt-4 border-t border-white/6 text-[10px] text-[#73706B] font-mono">
                    Posted{' '}
                    {new Date(rev.createdAt).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-[#1A1A1A]/50 border border-dashed border-white/12 rounded-2xl p-10 text-center">
              <Sparkles className="w-8 h-8 text-brand-accent mx-auto mb-3 opacity-70" />
              <h4 className="text-lg font-heading text-white mb-1">No Guest Reviews Yet</h4>
              <p className="text-[#8A8A8A] text-xs mb-5">
                Be the first guest to share your stay at {resort.name}
              </p>
              <button
                type="button"
                onClick={() => {
                  if (!session) router.push('/login');
                  else setShowReviewModal(true);
                }}
                className="px-6 py-2.5 bg-brand-accent hover:bg-brand-accent-hover text-white font-bold uppercase text-xs rounded-xl cursor-pointer"
              >
                Write First Review
              </button>
            </div>
          )}
        </section>
      </main>

      {/* Lightbox Modal */}
      {lightboxOpen && (
        <div
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 bg-[#0D0D0D]/92 backdrop-blur-md flex items-center justify-center p-4 animate-modal-fade"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-5xl w-full h-[65vh] sm:h-[75vh] rounded-2xl overflow-hidden border border-white/12 bg-[#141414]"
          >
            <SafeImage src={images[activeImgIndex]} alt={resort.name} fill className="object-cover" />
            <button
              type="button"
              aria-label="Close lightbox"
              onClick={() => setLightboxOpen(false)}
              className="absolute top-4 right-4 p-2.5 rounded-full bg-[#141414]/85 border border-white/15 text-white hover:text-brand-accent cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Review Submission Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-modal-fade">
          <div className="bg-[#1A1A1A] border border-white/12 rounded-2xl p-6 sm:p-8 max-w-lg w-full shadow-2xl relative animate-modal-zoom">
            <h3 className="text-2xl font-heading text-white mb-1">Write Your Guest Review</h3>
            <p className="text-[#8A8A8A] text-xs mb-6">
              Share your stay experience at {resort.name}
            </p>

            {reviewMsg && (
              <div
                className={`p-3 rounded-xl text-xs font-semibold mb-4 ${
                  reviewMsg.includes('Thank')
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                }`}
              >
                {reviewMsg}
              </div>
            )}

            <form onSubmit={handleReviewSubmit} className="space-y-5">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#A0A0A0] mb-2">
                  Star Rating
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setNewRating(star)}
                      className="p-1 focus:outline-none transition-transform hover:scale-110 cursor-pointer"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          star <= newRating ? 'fill-brand-accent text-brand-accent' : 'text-[#333]'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-bold text-brand-accent font-mono">
                    {newRating} / 5
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#A0A0A0] mb-1.5">
                  Headline
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Tranquil Overwater Escape"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full bg-[#141414] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-brand-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#A0A0A0] mb-1.5">
                  Detailed Review
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Tell future guests about your villa, dining, and service..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  className="w-full bg-[#141414] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-brand-accent focus:outline-none resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReviewModal(false)}
                  className="px-5 py-3 border border-white/12 text-[#D6D3CE] hover:text-white text-xs font-bold uppercase tracking-wider rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="px-6 py-3 bg-brand-accent hover:bg-brand-accent-hover text-white font-bold uppercase tracking-wider text-xs rounded-xl flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {reviewSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Publishing...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" /> Publish Review
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
