'use client';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  MapPin,
  Calendar as CalendarIcon,
  Users,
  Loader2,
  Heart,
  ChevronRight,
  ChevronLeft,
  ArrowUpRight,
  Star,
  Shield,
  Clock,
  Headphones,
  Globe,
  Send,
  Quote,
  Plus,
  Minus,
  Coffee,
  Compass,
  Anchor,
  Wind,
  X,
  Check,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { ResortGridSkeleton } from '@/components/SkeletonLoaders';
import SafeImage from '@/components/SafeImage';

const HomeResortMap = dynamic(() => import('@/components/ResortMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[340px] bg-[#0D0D0D] rounded-2xl border border-white/10 flex items-center justify-center text-xs uppercase tracking-widest text-brand-accent animate-pulse">
      Initializing Global Sanctuary Atlas...
    </div>
  ),
});

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

interface RoomTypeSummary {
  id: string;
  name: string;
  basePrice: number | string;
  maxOccupency: number;
}

interface RoomSummary {
  id: string;
  roomType: RoomTypeSummary;
}

interface Resort {
  id: string;
  name: string;
  location: string;
  latitude: number;
  longitude: number;
  description: string;
  rating: number;
  images: string[];
  rooms?: RoomSummary[];
}

interface HeroPreviewCard {
  src: string;
  thumb: string;
  tag: string;
  title: string;
  subtitle: string;
  query: string;
}

const HERO_CARDS: HeroPreviewCard[] = [
  {
    src: 'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&q=80&w=1200',
    thumb: 'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&q=80&w=500',
    tag: 'Ocean Sanctuary',
    title: 'Lagoon Overwater Villa',
    subtitle: 'Maldives Atoll',
    query: 'Maldives',
  },
  {
    src: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&q=80&w=1200',
    thumb: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&q=80&w=500',
    tag: 'Jungle Seclusion',
    title: 'Volcanic Teak Retreat',
    subtitle: 'Uluwatu, Bali',
    query: 'Bali',
  },
  {
    src: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&q=80&w=1200',
    thumb: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&q=80&w=500',
    tag: 'Winter Oasis',
    title: 'Thermal Alpine Chalet',
    subtitle: 'Aspen Ridge',
    query: 'Aspen',
  },
  {
    src: 'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&q=80&w=1200',
    thumb: 'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&q=80&w=500',
    tag: 'Cliffside Escape',
    title: 'Santorini Caldera Suite',
    subtitle: 'Oia, Greece',
    query: 'Santorini',
  },
];

const TESTIMONIALS = [
  {
    quote:
      'An unforgettable sanctuary. Waking up above turquoise water in the Maldives with seamless private concierge arrangements felt completely effortless.',
    initials: 'SM',
    name: 'Sarah Mitchell',
    role: 'Architectural Travel Writer · Maldives',
  },
  {
    quote:
      'Every property feels hand-selected for calm and proportion. From instant date filtering to private chef dining on the cliffside, nothing was left to chance.',
    initials: 'DK',
    name: 'Daniel Kellerman',
    role: 'Creative Director · Santorini',
  },
  {
    quote:
      'We booked an alpine thermal chalet for a week-long winter reset. Transparent pricing, swift check-in, and genuinely attentive hosts throughout our stay.',
    initials: 'AL',
    name: 'Amara Lindqvist',
    role: 'Wellness Founder · Swiss Alps',
  },
];

const POPULAR_DESTINATIONS = [
  { name: 'Maldives', type: 'Overwater Atolls' },
  { name: 'Bali', type: 'Tropical Sanctuary' },
  { name: 'Santorini', type: 'Coastal Cliffs' },
  { name: 'Swiss Alps', type: 'Alpine Chalets' },
  { name: 'Amalfi Coast', type: 'Mediterranean Sea' },
  { name: 'Aspen', type: 'Mountain Retreats' },
];

const getStartingPrice = (resort: Resort): number => {
  if (resort.rooms && resort.rooms.length > 0) {
    const prices = resort.rooms
      .map((r) => Number(r.roomType?.basePrice))
      .filter((n) => !Number.isNaN(n) && n > 0);
    if (prices.length > 0) return Math.min(...prices);
  }
  return Math.round((resort.rating || 4.8) * 120);
};

export default function HomePage() {
  const router = useRouter();
  const { data: session } = useSession();

  // Search bar state
  const [searchPlace, setSearchPlace] = useState('');
  const [isDestDropdownOpen, setIsDestDropdownOpen] = useState(false);

  // Dates
  const [checkInDate, setCheckInDate] = useState<Date | undefined>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d;
  });
  const [checkOutDate, setCheckOutDate] = useState<Date | undefined>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 19);
    return d;
  });

  // Guests & Rooms
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [rooms, setRooms] = useState(1);
  const [isGuestDropdownOpen, setIsGuestDropdownOpen] = useState(false);

  // Data & UI State
  const [resorts, setResorts] = useState<Resort[]>([]);
  const [totalProperties, setTotalProperties] = useState(100);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [selectedCard, setSelectedCard] = useState<HeroPreviewCard | null>(null);
  const [selectedMapResortId, setSelectedMapResortId] = useState<string | null>(null);
  const [showIntro, setShowIntro] = useState(true);
  const [activeTestimonial, setActiveTestimonial] = useState(0);

  // Interactive Concierge Request Modal (for Dining / Spa)
  const [conciergeExperience, setConciergeExperience] = useState<{
    category: 'Dining' | 'Wellness';
    title: string;
    price: string;
  } | null>(null);
  const [conciergeEmail, setConciergeEmail] = useState('');
  const [conciergeNotes, setConciergeNotes] = useState('');
  const [conciergeSent, setConciergeSent] = useState(false);

  // Stay Calculator
  const [calcRate, setCalcRate] = useState(420);
  const [calcNights, setCalcNights] = useState(5);
  const [calcGuests, setCalcGuests] = useState(2);

  // Dining & Spa tabs
  const [activeDiningMenu, setActiveDiningMenu] = useState<'breakfast' | 'tea' | 'dinner'>('dinner');
  const [activeSpaService, setActiveSpaService] = useState<'massage' | 'spring' | 'yoga'>('massage');

  // Dynamic ambient backdrop
  const [activeBgImage, setActiveBgImage] = useState(
    'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&q=80&w=1200'
  );

  // Refs
  const destRef = useRef<HTMLDivElement>(null);
  const guestRef = useRef<HTMLDivElement>(null);
  const destScrollRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const heroPinRef = useRef<HTMLDivElement>(null);
  const bookingBarRef = useRef<HTMLDivElement>(null);
  const staysSectionRef = useRef<HTMLDivElement>(null);
  const diningSectionRef = useRef<HTMLDivElement>(null);
  const spaSectionRef = useRef<HTMLDivElement>(null);
  const excursionsSectionRef = useRef<HTMLDivElement>(null);
  const statsSectionRef = useRef<HTMLDivElement>(null);
  const featuresSectionRef = useRef<HTMLDivElement>(null);
  const destinationSectionRef = useRef<HTMLDivElement>(null);
  const testimonialSectionRef = useRef<HTMLDivElement>(null);
  const calcSectionRef = useRef<HTMLDivElement>(null);
  const newsletterSectionRef = useRef<HTMLDivElement>(null);

  const dismissIntro = useCallback(() => {
    setShowIntro(false);
    document.body.style.overflow = '';
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('bookme_intro_seen', '1');
    }
  }, []);

  // Fetch resorts
  useEffect(() => {
    async function getResorts() {
      try {
        const res = await fetch('/api/resorts?page=1&limit=12');
        const data = await res.json();
        if (res.ok) {
          setResorts(data.resorts || []);
          if (typeof data.total === 'number' && data.total > 0) {
            setTotalProperties(data.total);
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    getResorts();
  }, []);

  // Outside clicks for dropdowns
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (destRef.current && !destRef.current.contains(event.target as Node)) {
        setIsDestDropdownOpen(false);
      }
      if (guestRef.current && !guestRef.current.contains(event.target as Node)) {
        setIsGuestDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // GSAP Animations
  useEffect(() => {
    if (loading) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const seenIntro = sessionStorage.getItem('bookme_intro_seen') === '1';

    let disposed = false;
    let ctx: gsap.Context | null = null;
    let heroCleanup: (() => void) | null = null;

    const rafId = requestAnimationFrame(() => {
      const scopeEl = rootRef.current;
      if (disposed || !scopeEl || !scopeEl.isConnected) return;

      ctx = gsap.context(() => {
        const setTargets = (selector: string, vars: gsap.TweenVars) => {
          const nodes = scopeEl.querySelectorAll(selector);
          if (nodes.length > 0) gsap.set(nodes, vars);
        };

        const animateHeroGroup = (
          selector: string,
          fromVars: gsap.TweenVars,
          toVars: gsap.TweenVars
        ) => {
          const nodes = scopeEl.querySelectorAll(selector);
          if (nodes.length > 0) gsap.fromTo(nodes, fromVars, toVars);
        };

        const playHeroAnimations = () => {
          if (disposed || !scopeEl.isConnected) return;
          if (prefersReducedMotion) {
            setTargets(
              '.hero-animate-tag, .hero-animate-title, .hero-animate-desc, .hero-animate-cta, .hero-animate-card',
              { opacity: 1, y: 0, scale: 1 }
            );
            return;
          }
          animateHeroGroup('.hero-animate-tag', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.65, ease: 'power3.out' });
          animateHeroGroup('.hero-animate-title', { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.8, delay: 0.08, ease: 'power3.out' });
          animateHeroGroup('.hero-animate-desc', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.7, delay: 0.16, ease: 'power3.out' });
          animateHeroGroup('.hero-animate-cta', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.7, delay: 0.24, ease: 'power3.out' });
          animateHeroGroup(
            '.hero-animate-card',
            { opacity: 0, scale: 0.9, y: 24 },
            { opacity: 1, scale: 1, y: 0, duration: 0.9, delay: 0.2, stagger: 0.1, ease: 'power3.out' }
          );
        };

        if (seenIntro || prefersReducedMotion) {
          dismissIntro();
          playHeroAnimations();
        } else {
          const introLoaderEl = scopeEl.querySelector('#intro-loader');
          const introLogoEl = scopeEl.querySelector('.intro-logo');
          const introSubtitleEl = scopeEl.querySelector('.intro-subtitle');
          const introBarEl = scopeEl.querySelector('.intro-loader-bar');

          if (!introLoaderEl || !introLogoEl || !introSubtitleEl || !introBarEl) {
            dismissIntro();
            playHeroAnimations();
          } else {
            const introTl = gsap.timeline({
              onComplete: () => {
                if (disposed || !scopeEl.isConnected) return;
                gsap.to(introLoaderEl, {
                  yPercent: -100,
                  duration: 0.75,
                  ease: 'power4.inOut',
                  onComplete: () => {
                    if (disposed || !scopeEl.isConnected) return;
                    dismissIntro();
                    playHeroAnimations();
                  },
                });
              },
            });

            introTl.to(introLogoEl, {
              opacity: 1,
              y: 0,
              duration: 0.6,
              ease: 'power3.out',
            });
            introTl.to(
              introSubtitleEl,
              { opacity: 1, duration: 0.45, ease: 'power2.out' },
              '-=0.35'
            );
            introTl.to(
              introBarEl,
              { scaleX: 1, duration: 0.85, ease: 'power2.inOut' },
              '-=0.3'
            );
            introTl.to([introLogoEl, introSubtitleEl], {
              opacity: 0,
              y: -10,
              duration: 0.35,
              ease: 'power2.in',
            });
          }
        }

        if (prefersReducedMotion) {
          setTargets('.reveal-text, .timeline-path-line, .stagger-card', {
            opacity: 1,
            y: 0,
            scaleY: 1,
          });
          return;
        }

        const isDesktop = window.innerWidth >= 1024 && !('ontouchstart' in window);
        if (isDesktop) {
          const backdropEl = scopeEl.querySelector('.fixed-backdrop-bg');
          if (backdropEl) {
            gsap.to(backdropEl, {
              scale: 1.15,
              y: 60,
              ease: 'none',
              scrollTrigger: {
                trigger: scopeEl,
                start: 'top top',
                end: 'bottom bottom',
                scrub: true,
              },
            });
          }

          const hero = heroPinRef.current;
          if (hero) {
            const card1 = hero.querySelector('.floating-card-1');
            const card2 = hero.querySelector('.floating-card-2');
            const card3 = hero.querySelector('.floating-card-3');
            const card4 = hero.querySelector('.floating-card-4');

            const onMouseMove = (e: MouseEvent) => {
              if (disposed || !hero.isConnected) return;
              const rect = hero.getBoundingClientRect();
              const x = (e.clientX - rect.left - rect.width / 2) / (rect.width / 2);
              const y = (e.clientY - rect.top - rect.height / 2) / (rect.height / 2);

              if (card1) gsap.to(card1, { x: x * 20, y: y * 20, rotateY: x * 10, rotateX: -y * 10, duration: 0.7, ease: 'power2.out', overwrite: 'auto' });
              if (card2) gsap.to(card2, { x: x * -16, y: y * -16, rotateY: x * 12, rotateX: -y * 12, duration: 0.8, ease: 'power2.out', overwrite: 'auto' });
              if (card3) gsap.to(card3, { x: x * 22, y: y * -18, rotateY: x * -10, rotateX: -y * 10, duration: 0.75, ease: 'power2.out', overwrite: 'auto' });
              if (card4) gsap.to(card4, { x: x * -18, y: y * 16, rotateY: x * -12, rotateX: -y * 12, duration: 0.8, ease: 'power2.out', overwrite: 'auto' });
            };
            hero.addEventListener('mousemove', onMouseMove);
            heroCleanup = () => hero.removeEventListener('mousemove', onMouseMove);
          }
        }

        // Ambient backdrop swaps
        const swaps = [
          { ref: staysSectionRef, enter: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&q=80&w=1200', back: 'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&q=80&w=1200' },
          { ref: diningSectionRef, enter: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&q=80&w=1200', back: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&q=80&w=1200' },
          { ref: spaSectionRef, enter: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&q=80&w=1200', back: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&q=80&w=1200' },
          { ref: excursionsSectionRef, enter: 'https://images.unsplash.com/photo-1567899378494-47b22a2ae96a?auto=format&fit=crop&q=80&w=1200', back: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&q=80&w=1200' },
        ];
        swaps.forEach(({ ref, enter, back }) => {
          if (!ref.current) return;
          ScrollTrigger.create({
            trigger: ref.current,
            start: 'top center',
            onEnter: () => setActiveBgImage(enter),
            onEnterBack: () => setActiveBgImage(back),
          });
        });

        // Clean reveal-once text headers
        scopeEl.querySelectorAll<HTMLElement>('.reveal-text').forEach((el) => {
          gsap.fromTo(
            el,
            { y: '100%', opacity: 0 },
            {
              y: '0%',
              opacity: 1,
              duration: 0.9,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: el,
                start: 'top 94%',
                toggleActions: 'play none none none',
              },
            }
          );
        });

        // Reliable one-shot section fade-ins (never hide #booking-card map on load)
        const panels = [
          staysSectionRef.current,
          diningSectionRef.current,
          spaSectionRef.current,
          excursionsSectionRef.current,
          calcSectionRef.current,
          statsSectionRef.current,
          featuresSectionRef.current,
          destinationSectionRef.current,
          testimonialSectionRef.current,
          newsletterSectionRef.current,
        ];
        panels.forEach((panel) => {
          if (!panel) return;
          gsap.fromTo(
            panel,
            { opacity: 0, y: 24 },
            {
              opacity: 1,
              y: 0,
              duration: 0.75,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: panel,
                start: 'top 92%',
                toggleActions: 'play none none none',
              },
            }
          );
        });

        const timelineLineEl = scopeEl.querySelector('.timeline-path-line');
        if (timelineLineEl && excursionsSectionRef.current) {
          gsap.fromTo(
            timelineLineEl,
            { scaleY: 0 },
            {
              scaleY: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: excursionsSectionRef.current,
                start: 'top 65%',
                end: 'bottom 70%',
                scrub: true,
              },
            }
          );
        }

        ScrollTrigger.refresh();
      }, scopeEl);
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      heroCleanup?.();
      ctx?.revert();
      document.body.style.overflow = '';
    };
  }, [loading, dismissIntro]);

  // Favorites
  useEffect(() => {
    async function loadFavorites() {
      try {
        const res = await fetch('/api/favorites');
        if (res.ok) {
          const data = await res.json();
          if (data.favoriteIds) setFavorites(data.favoriteIds);
        }
      } catch (e) {
        console.error('Error loading favorites:', e);
      }
    }
    if (session) {
      loadFavorites();
    }
  }, [session]);

  const toggleFavorite = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!session) {
      router.push('/login?callbackUrl=' + encodeURIComponent(window.location.pathname));
      return;
    }

    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((favId) => favId !== id) : [...prev, id]
    );

    try {
      const res = await fetch('/api/favorites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resortId: id }),
      });
      const data = await res.json();
      if (!res.ok && data.loginRequired) {
        router.push('/login?callbackUrl=' + encodeURIComponent(window.location.pathname));
      } else if (data.favoriteIds) {
        setFavorites(data.favoriteIds);
      }
    } catch (err) {
      console.error('Error toggling favorite:', err);
    }
  };

  const handleCheckInSelect = (date: Date | undefined) => {
    setCheckInDate(date);
    if (date && (!checkOutDate || checkOutDate <= date)) {
      const nextOut = new Date(date);
      nextOut.setDate(nextOut.getDate() + 3);
      setCheckOutDate(nextOut);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchPlace.trim()) params.set('query', searchPlace.trim());
    if (checkInDate) params.set('checkIn', checkInDate.toISOString().split('T')[0]);
    if (checkOutDate) params.set('checkOut', checkOutDate.toISOString().split('T')[0]);
    params.set('guests', String(adults + children));
    params.set('rooms', String(rooms));
    router.push(`/resorts?${params.toString()}`);
  };

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) return;
    setSubscribing(true);
    setTimeout(() => {
      setSubscribing(false);
      setIsSubscribed(true);
      setEmail('');
    }, 800);
  };

  const handleConciergeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setConciergeSent(true);
    setTimeout(() => {
      setConciergeExperience(null);
      setConciergeSent(false);
      setConciergeEmail('');
      setConciergeNotes('');
    }, 1800);
  };

  const getFormattedGuests = () => {
    const total = adults + children;
    return `${total} guest${total > 1 ? 's' : ''}, ${rooms} room${rooms > 1 ? 's' : ''}`;
  };

  const scrollCarousel = (ref: React.RefObject<HTMLDivElement | null>, direction: 'left' | 'right') => {
    if (ref.current) {
      const { scrollLeft, clientWidth } = ref.current;
      const offset = direction === 'left' ? -clientWidth * 0.7 : clientWidth * 0.7;
      ref.current.scrollTo({ left: scrollLeft + offset, behavior: 'smooth' });
    }
  };

  const getSuggestions = () => {
    const q = searchPlace.trim().toLowerCase();
    const matchedResorts = resorts
      .filter((r) => r.name.toLowerCase().includes(q) || r.location.toLowerCase().includes(q))
      .map((r) => ({ name: r.name, type: r.location }));

    const all = [...POPULAR_DESTINATIONS, ...matchedResorts];
    const unique = Array.from(new Map(all.map((item) => [item.name, item])).values());

    if (!q) return POPULAR_DESTINATIONS;
    return unique.filter((item) => item.name.toLowerCase().includes(q) || item.type.toLowerCase().includes(q)).slice(0, 6);
  };

  // Calculator
  const totalStayCost = calcRate * calcNights;
  const matchClassification = () => {
    if (calcRate < 260) return 'Boutique Garden Pavilion';
    if (calcRate < 520) return 'Executive Lagoon Suite';
    if (calcRate < 950) return 'Premium Overwater Villa';
    return 'Royal Ocean Sanctuary';
  };

  const diningMenus = {
    breakfast: {
      title: 'Floating Lagoon Breakfast',
      desc: 'Wake up to a bespoke sunrise breakfast tray floating gently in your private plunge pool with cold-pressed tropical elixirs.',
      price: '$85 / guest',
      tag: 'ORGANIC & FRESH',
    },
    tea: {
      title: 'Sunset Cliffside High Tea',
      desc: 'Indulge in artisanal single-estate infusions and coastal delicacies perched high above the shoreline.',
      price: '$120 / guest',
      tag: 'CURATED HERITAGE',
    },
    dinner: {
      title: 'Cinematic Oceanfront Fine Dining',
      desc: 'A custom multi-course chef degustation set directly on the beachfront sand illuminated by open fire embers.',
      price: '$240 / guest',
      tag: 'MICHELIN INSPIRED',
    },
  };

  const spaServices = {
    massage: {
      title: 'Deep Tissue Balinese Ritual',
      desc: 'Traditional deep-muscle pressure points combined with volcanic hot stone layouts to restore vital flow.',
      duration: '90 Minutes',
      price: '$190',
    },
    spring: {
      title: 'Private Mineral Hot Springs',
      desc: 'Recharge in natural therapeutic mineral thermal waters carved directly into the coastal stone cliffs.',
      duration: '60 Minutes',
      price: '$140',
    },
    yoga: {
      title: 'Sunset Infinity Yoga Meditation',
      desc: 'Vinyasa flow sessions led by master instructors on our overwater teak pavilion at golden hour.',
      duration: '75 Minutes',
      price: '$95',
    },
  };

  const cardPositions = [
    'floating-card-1 top-[14%] right-[3%] xl:right-[4%] -rotate-6',
    'floating-card-2 bottom-[14%] right-[4%] xl:right-[6%] rotate-6',
    'floating-card-3 bottom-[12%] left-[3%] xl:left-[5%] -rotate-6',
    'floating-card-4 top-[14%] left-[3%] xl:left-[5%] rotate-6',
  ];

  const currentTestimonial = TESTIMONIALS[activeTestimonial];

  return (
    <div ref={rootRef} className="w-full min-h-screen bg-transparent text-[#E5E5E5] antialiased relative overflow-x-clip">
      {/* Intro Preloader Overlay */}
      {showIntro && (
        <div
          id="intro-loader"
          className="fixed inset-0 w-full h-full bg-[#090909] z-[9999] flex flex-col justify-center items-center overflow-hidden"
        >
          <button
            type="button"
            onClick={dismissIntro}
            className="absolute top-6 right-6 text-[10px] font-bold uppercase tracking-[0.2em] text-[#8A8A8A] hover:text-white border border-white/10 px-3.5 py-2 rounded-lg transition-colors cursor-pointer"
          >
            Skip Intro
          </button>
          <div className="flex flex-col items-center max-w-md w-full px-6 text-center select-none">
            <div className="overflow-hidden mb-5">
              <span className="intro-logo font-heading text-3xl sm:text-5xl font-normal text-white tracking-[0.22em] block opacity-0 translate-y-full">
                BOOKME<span className="text-brand-accent">.COM</span>
              </span>
            </div>
            <div className="w-48 h-[1px] bg-white/10 relative overflow-hidden rounded">
              <div className="intro-loader-bar absolute inset-y-0 left-0 w-full bg-brand-accent origin-left scale-x-0" />
            </div>
            <span className="intro-subtitle text-[9px] font-bold uppercase tracking-[0.35em] text-[#73706B] mt-3.5 opacity-0 block">
              Quiet Luxury Escapes
            </span>
          </div>
        </div>
      )}

      {/* Fixed ambient backdrop */}
      <div
        className="fixed-backdrop-bg transition-all duration-1000"
        style={{ backgroundImage: `url('${activeBgImage}')` }}
      />
      <div className="fixed-backdrop-overlay" />

      {/* 1. HERO SECTION */}
      <section
        ref={heroPinRef}
        className="relative w-full min-h-[100svh] pt-24 sm:pt-28 pb-10 flex flex-col justify-between overflow-hidden bg-transparent z-10"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[18%] left-1/2 -translate-x-1/2 w-[780px] h-[420px] rounded-full opacity-40 blur-[120px]"
          style={{
            background:
              'radial-gradient(circle, rgba(185,120,79,0.28) 0%, rgba(20,20,20,0) 72%)',
          }}
        />
        <div className="flex-1 flex items-center justify-center relative">
          {/* Center Editorial Column */}
          <div className="max-w-2xl mx-auto px-5 sm:px-8 w-full text-center relative z-30">
            <div className="flex flex-col items-center justify-center">
              <span className="hero-animate-tag inline-flex items-center gap-2 rounded-full bg-white/[0.04] border border-white/12 px-4 py-1.5 text-[10px] sm:text-[11px] font-bold text-brand-accent uppercase tracking-[0.26em] mb-5 backdrop-blur-md">
                <Sparkles className="h-3 w-3 shrink-0" />
                <span>Private Resort Sanctuaries</span>
              </span>
              <h1 className="hero-animate-title font-heading text-4xl sm:text-6xl lg:text-7xl xl:text-[84px] font-normal leading-[1.04] tracking-tight text-white">
                Where Every Stay Feels Like{' '}
                <span className="italic text-brand-accent font-normal">Home</span>
              </h1>
              <p className="hero-animate-desc mt-5 max-w-xl text-xs sm:text-sm md:text-[15px] text-[#C2BEB8] leading-relaxed font-normal">
                Discover unmatched tranquility over crystalline lagoons, cliffside villas, and alpine ridges curated for complete privacy and effortless booking.
              </p>
              <div className="hero-animate-cta mt-8 flex flex-wrap items-center justify-center gap-3.5">
                <Button
                  type="button"
                  onClick={() => router.push('/resorts')}
                  className="bg-brand-accent hover:bg-brand-accent-hover text-white text-[11px] font-bold uppercase tracking-[0.16em] py-6 px-7 rounded-xl shadow-[0_12px_32px_rgba(185,120,79,0.28)] transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                >
                  Explore Resorts
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push('/book?view=map')}
                  className="bg-white/[0.04] hover:bg-white/[0.1] border border-white/15 hover:border-brand-accent/50 text-white text-[11px] font-bold uppercase tracking-[0.16em] py-6 px-7 rounded-xl backdrop-blur-md transition-all cursor-pointer"
                >
                  Browse Stays Map
                </Button>
              </div>
            </div>

            {/* Mobile/Tablet/Small-Laptop Preview Strip (< xl) */}
            <div className="mt-10 xl:hidden">
              <div className="flex gap-3.5 overflow-x-auto pb-2 scrollbar-none snap-x snap-mandatory text-left">
                {HERO_CARDS.map((card) => (
                  <button
                    key={card.title}
                    type="button"
                    onClick={() => setSelectedCard(card)}
                    className="snap-start shrink-0 w-[215px] sm:w-[240px] rounded-2xl border border-white/12 bg-[#1A1A1A]/90 backdrop-blur-xl overflow-hidden hover:border-brand-accent/70 transition-all cursor-pointer text-left group shadow-xl"
                  >
                    <div className="relative h-28 w-full border-b border-white/8 overflow-hidden">
                      <SafeImage
                        src={card.thumb}
                        alt={card.title}
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#141414]/75 via-transparent to-transparent" />
                      <span className="absolute top-2.5 left-2.5 bg-[#141414]/85 backdrop-blur-md border border-white/10 px-2 py-0.5 rounded-full text-[8px] font-bold text-brand-accent tracking-widest uppercase">
                        {card.tag}
                      </span>
                    </div>
                    <div className="p-3.5">
                      <span className="text-xs font-bold text-white block truncate group-hover:text-brand-accent transition-colors">
                        {card.title}
                      </span>
                      <span className="text-[10px] text-[#8A8A8A] mt-0.5 block truncate">
                        {card.subtitle}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Scattered 3D Floating Editorial Cards on xl+ (zero overlap with center max-w-2xl) */}
          {HERO_CARDS.map((card, i) => (
            <button
              key={card.title}
              type="button"
              onClick={() => setSelectedCard(card)}
              className={`hero-animate-card ${cardPositions[i]} absolute w-[210px] 2xl:w-[230px] rounded-2xl border border-white/12 overflow-hidden shadow-[0_24px_48px_rgba(0,0,0,0.6)] bg-[#1A1A1A]/92 backdrop-blur-xl z-10 cursor-pointer hidden xl:block hover:border-brand-accent transition-all duration-300 hover:scale-[1.03] text-left group`}
            >
              <div className="relative w-full h-36 2xl:h-40 border-b border-white/8 overflow-hidden">
                <SafeImage
                  src={card.thumb}
                  alt={card.title}
                  fill
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#141414]/75 via-transparent to-transparent" />
                <span className="absolute top-2.5 left-2.5 bg-[#141414]/85 backdrop-blur-md border border-white/12 px-2 py-0.5 rounded-full text-[8px] font-bold text-brand-accent tracking-widest uppercase">
                  {card.tag}
                </span>
              </div>
              <div className="p-3.5">
                <span className="text-xs font-bold text-white block truncate group-hover:text-brand-accent transition-colors">
                  {card.title}
                </span>
                <span className="text-[10px] text-[#8A8A8A] mt-0.5 block truncate">{card.subtitle}</span>
              </div>
            </button>
          ))}
        </div>

        {/* Hero Bottom Stats Strip */}
        <div className="max-w-5xl mx-auto w-full px-5 sm:px-8 pt-6 relative z-30">
          <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-white/12 pt-5 text-center sm:text-left gap-4">
            <div className="sm:pr-5">
              <span className="text-lg sm:text-2xl font-light text-white font-mono">{totalProperties}+</span>
              <span className="block text-[9px] sm:text-[10px] uppercase tracking-[0.2em] text-[#8A8A8A] mt-0.5">
                Curated Properties
              </span>
            </div>
            <div className="sm:border-l sm:border-white/10 sm:px-5">
              <span className="text-lg sm:text-2xl font-light text-white font-mono">4.9 ★</span>
              <span className="block text-[9px] sm:text-[10px] uppercase tracking-[0.2em] text-[#8A8A8A] mt-0.5">
                Verified Rating
              </span>
            </div>
            <div className="sm:border-l sm:border-white/10 sm:px-5">
              <span className="text-lg sm:text-2xl font-light text-white font-mono">10+</span>
              <span className="block text-[9px] sm:text-[10px] uppercase tracking-[0.2em] text-[#8A8A8A] mt-0.5">
                Global Regions
              </span>
            </div>
            <div className="sm:border-l sm:border-white/10 sm:pl-5">
              <span className="text-lg sm:text-2xl font-light text-brand-accent font-mono">24/7</span>
              <span className="block text-[9px] sm:text-[10px] uppercase tracking-[0.2em] text-[#8A8A8A] mt-0.5">
                Concierge Desk
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. INTERACTIVE STAY FINDER + LIVE WORLD MAP */}
      <section
        ref={bookingBarRef}
        id="booking-card"
        className="w-full bg-[#141414]/95 backdrop-blur-md px-4 sm:px-8 md:px-14 lg:px-16 py-16 md:py-24 border-y border-white/8 relative z-30 text-left isolate"
      >
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <span className="text-[10px] font-bold text-brand-accent uppercase tracking-[0.25em] block mb-2">
              FIND YOUR ESCAPE
            </span>
            <h2 className="font-heading text-3xl md:text-5xl font-normal text-white tracking-tight leading-tight overflow-hidden">
              <span className="reveal-text block">Interactive Stay Finder</span>
            </h2>
            <p className="text-xs sm:text-sm text-[#8A8A8A] mt-2 max-w-2xl">
              Choose your destination, dates, and travel party. Explore properties live on the global sanctuary map below.
            </p>
          </div>

          <form
            onSubmit={handleSearch}
            className="bg-[#1A1A1A]/90 backdrop-blur-md border border-white/10 rounded-2xl p-2.5 sm:p-3 flex flex-col lg:flex-row items-stretch lg:items-center gap-2 shadow-2xl relative z-20"
          >
            {/* Destination Field */}
            <div
              ref={destRef}
              className="relative flex-[1.3] flex flex-col px-4 py-2.5 border-b lg:border-b-0 lg:border-r border-white/8 cursor-pointer hover:bg-white/[0.03] rounded-xl transition-colors"
              onClick={() => {
                setIsDestDropdownOpen(true);
                setIsGuestDropdownOpen(false);
              }}
            >
              <label
                htmlFor="hero-dest-input"
                className="text-[9px] font-bold text-[#8A8A8A] uppercase tracking-[0.18em]"
              >
                Destination
              </label>
              <input
                id="hero-dest-input"
                type="text"
                value={searchPlace}
                onChange={(e) => {
                  setSearchPlace(e.target.value);
                  setIsDestDropdownOpen(true);
                }}
                placeholder="Maldives, Bali, Swiss Alps..."
                className="bg-transparent text-xs sm:text-sm font-semibold text-white outline-none border-none p-0 mt-1 placeholder:text-[#555] w-full"
              />

              {isDestDropdownOpen && (
                <div
                  className="absolute top-[calc(100%+8px)] left-0 w-full lg:w-[320px] bg-[#1A1A1A] border border-white/12 rounded-xl shadow-2xl p-3 z-50 text-left"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="block text-[9px] font-bold text-[#8A8A8A] uppercase tracking-widest mb-2 px-2">
                    Suggested Destinations
                  </span>
                  <div className="flex flex-col gap-1 max-h-[240px] overflow-y-auto scrollbar-none">
                    {getSuggestions().map((item, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSearchPlace(item.name);
                          setIsDestDropdownOpen(false);
                        }}
                        className="w-full flex items-center gap-3 px-2.5 py-2 rounded-lg hover:bg-white/5 transition-colors group text-left cursor-pointer"
                      >
                        <MapPin className="h-4 w-4 text-[#8A8A8A] group-hover:text-brand-accent transition-colors shrink-0" />
                        <div className="min-w-0">
                          <span className="block text-xs font-semibold text-[#E5E5E5] truncate">
                            {item.name}
                          </span>
                          <span className="block text-[10px] text-[#8A8A8A] truncate">
                            {item.type}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Check-in Date Picker */}
            <div className="flex-[1.05] flex flex-col px-4 py-2.5 border-b lg:border-b-0 lg:border-r border-white/8 hover:bg-white/[0.03] rounded-xl transition-colors">
              <span className="text-[9px] font-bold text-[#8A8A8A] uppercase tracking-[0.18em]">
                Check In
              </span>
              <Popover>
                <PopoverTrigger
                  type="button"
                  className="text-left bg-transparent text-xs sm:text-sm font-semibold text-white mt-1 border-none p-0 flex items-center justify-between w-full cursor-pointer"
                >
                  <span>
                    {checkInDate
                      ? checkInDate.toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })
                      : 'Select date'}
                  </span>
                  <CalendarIcon className="h-3.5 w-3.5 text-brand-accent shrink-0" />
                </PopoverTrigger>
                <PopoverContent
                  className="w-auto p-0 bg-[#1A1A1A] border-white/15 shadow-2xl"
                  align="start"
                  sideOffset={8}
                >
                  <Calendar
                    mode="single"
                    selected={checkInDate}
                    onSelect={handleCheckInSelect}
                    disabled={(d) => d < new Date(new Date().setHours(0, 0, 0, 0))}
                    className="bg-[#1A1A1A] text-white"
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* Check-out Date Picker */}
            <div className="flex-[1.05] flex flex-col px-4 py-2.5 border-b lg:border-b-0 lg:border-r border-white/8 hover:bg-white/[0.03] rounded-xl transition-colors">
              <span className="text-[9px] font-bold text-[#8A8A8A] uppercase tracking-[0.18em]">
                Check Out
              </span>
              <Popover>
                <PopoverTrigger
                  type="button"
                  className="text-left bg-transparent text-xs sm:text-sm font-semibold text-white mt-1 border-none p-0 flex items-center justify-between w-full cursor-pointer"
                >
                  <span>
                    {checkOutDate
                      ? checkOutDate.toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })
                      : 'Select date'}
                  </span>
                  <CalendarIcon className="h-3.5 w-3.5 text-brand-accent shrink-0" />
                </PopoverTrigger>
                <PopoverContent
                  className="w-auto p-0 bg-[#1A1A1A] border-white/15 shadow-2xl"
                  align="start"
                  sideOffset={8}
                >
                  <Calendar
                    mode="single"
                    selected={checkOutDate}
                    onSelect={setCheckOutDate}
                    disabled={(d) =>
                      d <= (checkInDate || new Date(new Date().setHours(0, 0, 0, 0)))
                    }
                    className="bg-[#1A1A1A] text-white"
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* Guests & Rooms Selector */}
            <div
              ref={guestRef}
              className="relative flex-[1.2] flex flex-col px-4 py-2.5 cursor-pointer hover:bg-white/[0.03] rounded-xl transition-colors"
              onClick={() => {
                setIsGuestDropdownOpen(!isGuestDropdownOpen);
                setIsDestDropdownOpen(false);
              }}
            >
              <span className="text-[9px] font-bold text-[#8A8A8A] uppercase tracking-[0.18em]">
                Guests &amp; Suites
              </span>
              <div className="text-xs sm:text-sm font-semibold text-white mt-1 flex items-center justify-between w-full">
                <span>{getFormattedGuests()}</span>
                <Users className="h-3.5 w-3.5 text-brand-accent shrink-0" />
              </div>

              {isGuestDropdownOpen && (
                <div
                  className="absolute top-[calc(100%+8px)] left-0 sm:left-auto sm:right-0 w-full sm:w-[280px] bg-[#1A1A1A] border border-white/12 rounded-xl shadow-2xl p-4 z-50 space-y-4"
                  onClick={(e) => e.stopPropagation()}
                >
                  {[
                    {
                      label: 'Adults',
                      sub: 'Ages 13+',
                      value: adults,
                      min: 1,
                      max: 10,
                      onChange: setAdults,
                    },
                    {
                      label: 'Children',
                      sub: 'Ages 2 – 12',
                      value: children,
                      min: 0,
                      max: 6,
                      onChange: setChildren,
                    },
                    {
                      label: 'Suites / Rooms',
                      sub: 'Minimum 1',
                      value: rooms,
                      min: 1,
                      max: 5,
                      onChange: setRooms,
                    },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center justify-between">
                      <div>
                        <span className="block text-xs font-semibold text-[#E5E5E5]">{item.label}</span>
                        <span className="block text-[10px] text-[#8A8A8A]">{item.sub}</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          disabled={item.value <= item.min}
                          onClick={() => item.onChange(Math.max(item.min, item.value - 1))}
                          aria-label={`Decrease ${item.label}`}
                          className="w-7 h-7 rounded-full border border-white/15 hover:border-brand-accent flex items-center justify-center text-[#A0A0A0] hover:text-white disabled:opacity-30 transition-colors cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="text-xs font-bold w-4 text-center text-white font-mono">
                          {item.value}
                        </span>
                        <button
                          type="button"
                          disabled={item.value >= item.max}
                          onClick={() => item.onChange(Math.min(item.max, item.value + 1))}
                          aria-label={`Increase ${item.label}`}
                          className="w-7 h-7 rounded-full border border-white/15 hover:border-brand-accent flex items-center justify-center text-[#A0A0A0] hover:text-white disabled:opacity-30 transition-colors cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}

                  <div className="flex items-center justify-between pt-3 border-t border-white/8">
                    <button
                      type="button"
                      onClick={() => {
                        setAdults(2);
                        setChildren(0);
                        setRooms(1);
                      }}
                      className="text-[10px] font-bold text-[#8A8A8A] hover:text-white uppercase tracking-wider cursor-pointer"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsGuestDropdownOpen(false)}
                      className="bg-brand-accent hover:bg-brand-accent-hover text-white text-[10px] font-bold uppercase tracking-wider px-4 py-1.5 rounded-lg transition-all cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              )}
            </div>

            <Button
              type="submit"
              className="bg-brand-accent hover:bg-brand-accent-hover text-white py-6 px-7 rounded-xl shrink-0 font-bold text-[11px] uppercase tracking-[0.16em] cursor-pointer"
            >
              Search Stays
            </Button>
          </form>

          {/* Interactive Global Map */}
          <div className="w-full mt-8 sm:mt-10 relative h-[340px] sm:h-[420px] md:h-[480px]">
            <HomeResortMap
              resorts={resorts}
              selectedResortId={selectedMapResortId}
              onMarkerClick={(id) => setSelectedMapResortId(id)}
              focusQuery={searchPlace}
              minHeight={340}
            />
          </div>
        </div>
      </section>

      {/* 3. FEATURED STAYS (ASYMMETRIC EDITORIAL GRID) */}
      <section
        ref={staysSectionRef}
        className="w-full bg-[#141414]/92 backdrop-blur-md px-4 sm:px-8 md:px-14 lg:px-16 py-16 md:py-24 border-b border-white/8 relative z-10"
      >
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between mb-10 md:mb-12 gap-4">
            <div>
              <span className="text-[10px] font-bold text-brand-accent uppercase tracking-[0.25em] block mb-2">
                FEATURED STAYS
              </span>
              <h2 className="font-heading text-3xl md:text-5xl font-normal text-white tracking-tight leading-tight overflow-hidden">
                <span className="reveal-text block">Our Curated Accommodations</span>
              </h2>
            </div>
            <Link
              href="/resorts"
              className="text-[11px] font-bold text-brand-accent uppercase tracking-[0.16em] hover:text-white transition-colors flex items-center gap-1.5 shrink-0"
            >
              View All Resorts <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <ResortGridSkeleton count={3} />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 text-left">
              {resorts[0] && (
                <div
                  onClick={() => router.push(`/resorts/${resorts[0].id}`)}
                  className="lg:col-span-8 group cursor-pointer flex flex-col"
                >
                  <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-white/10">
                    <SafeImage
                      src={resorts[0].images?.[0]}
                      alt={resorts[0].name}
                      fill
                      className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0D0D0D]/80 via-transparent to-transparent" />
                    <div className="absolute top-4 left-4 bg-[#141414]/90 backdrop-blur-md border border-white/10 py-1 px-3 rounded-full flex items-center gap-1.5">
                      <Star className="h-3 w-3 fill-brand-accent text-brand-accent shrink-0" />
                      <span className="text-[10px] font-bold text-white font-mono">
                        {(resorts[0].rating || 4.9).toFixed(1)}
                      </span>
                    </div>
                    <button
                      type="button"
                      aria-label="Save resort to favorites"
                      onClick={(e) => toggleFavorite(resorts[0].id, e)}
                      className="absolute top-4 right-4 bg-[#141414]/85 backdrop-blur-md border border-white/10 p-2.5 rounded-full text-white hover:border-brand-accent transition-colors cursor-pointer"
                    >
                      <Heart
                        className={`h-4 w-4 ${
                          favorites.includes(resorts[0].id)
                            ? 'fill-brand-accent text-brand-accent'
                            : 'text-[#A0A0A0]'
                        }`}
                      />
                    </button>
                    <div className="absolute bottom-4 left-4 bg-[#141414]/85 backdrop-blur-md border border-white/10 py-1 px-3 rounded-lg text-[9px] uppercase font-bold tracking-[0.2em] text-brand-accent">
                      Signature Sanctuary
                    </div>
                  </div>
                  <div className="mt-4 flex items-baseline justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="text-lg sm:text-xl font-semibold text-white group-hover:text-brand-accent transition-colors truncate">
                        {resorts[0].name}
                      </h3>
                      <div className="flex items-center gap-1.5 text-xs text-[#8A8A8A] mt-1">
                        <MapPin className="h-3.5 w-3.5 text-brand-accent shrink-0" />
                        <span className="truncate">{resorts[0].location}</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-base sm:text-lg font-bold text-brand-accent font-mono">
                        From ${getStartingPrice(resorts[0])}
                      </span>
                      <span className="text-[10px] text-[#8A8A8A] uppercase font-semibold block">
                        / night
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-8">
                {[resorts[1], resorts[2]].filter(Boolean).map((r) => (
                  <div
                    key={r.id}
                    onClick={() => router.push(`/resorts/${r.id}`)}
                    className="group cursor-pointer flex flex-col"
                  >
                    <div className="relative aspect-[16/10] sm:aspect-[4/3] overflow-hidden rounded-2xl border border-white/10">
                      <SafeImage
                        src={r.images?.[0]}
                        alt={r.name}
                        fill
                        className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0D0D0D]/70 via-transparent to-transparent" />
                      <div className="absolute top-3 left-3 bg-[#141414]/90 backdrop-blur-md border border-white/10 py-1 px-2.5 rounded-full flex items-center gap-1">
                        <Star className="h-3 w-3 fill-brand-accent text-brand-accent shrink-0" />
                        <span className="text-[10px] font-bold text-white font-mono">
                          {(r.rating || 4.8).toFixed(1)}
                        </span>
                      </div>
                      <button
                        type="button"
                        aria-label="Save resort to favorites"
                        onClick={(e) => toggleFavorite(r.id, e)}
                        className="absolute top-3 right-3 bg-[#141414]/85 backdrop-blur-md border border-white/10 p-2 rounded-full text-white hover:border-brand-accent transition-colors cursor-pointer"
                      >
                        <Heart
                          className={`h-3.5 w-3.5 ${
                            favorites.includes(r.id)
                              ? 'fill-brand-accent text-brand-accent'
                              : 'text-[#A0A0A0]'
                          }`}
                        />
                      </button>
                    </div>
                    <div className="mt-3.5 flex items-baseline justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="text-sm font-semibold text-white group-hover:text-brand-accent transition-colors truncate">
                          {r.name}
                        </h4>
                        <span className="text-[11px] text-[#8A8A8A] block mt-0.5 truncate">
                          {r.location}
                        </span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-sm font-bold text-brand-accent font-mono">
                          ${getStartingPrice(r)}
                        </span>
                        <span className="text-[9px] text-[#8A8A8A] uppercase font-semibold block">
                          / night
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 4. EPICUREAN DINING SANCTUM */}
      <section
        ref={diningSectionRef}
        className="w-full bg-[#141414]/95 backdrop-blur-md px-4 sm:px-8 md:px-14 lg:px-16 py-16 md:py-24 border-b border-white/8 relative z-10 text-left"
      >
        <div className="max-w-7xl mx-auto">
          <span className="text-[10px] font-bold text-brand-accent uppercase tracking-[0.25em] block mb-2">
            EPICUREAN EXPERIENCE
          </span>
          <h2 className="font-heading text-3xl md:text-5xl font-normal text-white tracking-tight leading-tight mb-10 md:mb-12 overflow-hidden">
            <span className="reveal-text block">The Art of Culinary Rejuvenation</span>
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-5 relative rounded-2xl overflow-hidden min-h-[260px] sm:min-h-[320px] border border-white/10">
              <SafeImage
                src="https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&q=80&w=900"
                alt="Culinary dining setup"
                fill
                className="object-cover transition-transform duration-700 hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0D0D0D]/90 via-transparent to-transparent" />
              <div className="absolute bottom-6 left-6 right-6 z-10">
                <span className="text-[9px] font-bold text-brand-accent uppercase tracking-[0.22em] block mb-1">
                  LOCAL HARVEST
                </span>
                <span className="text-sm font-semibold text-white block">
                  Sourced Fresh from Island Organic Farms
                </span>
              </div>
            </div>

            <div className="lg:col-span-7 bg-[#1A1A1A] border border-white/10 rounded-2xl p-6 sm:p-8 flex flex-col justify-between min-h-[320px]">
              <div>
                <div className="flex flex-wrap gap-4 sm:gap-6 border-b border-white/8 pb-4 mb-6">
                  {([
                    { id: 'breakfast', label: 'Breakfast' },
                    { id: 'tea', label: 'High Tea' },
                    { id: 'dinner', label: 'Sunset Dinner' },
                  ] as const).map((menu) => (
                    <button
                      key={menu.id}
                      type="button"
                      onClick={() => setActiveDiningMenu(menu.id)}
                      className={`text-xs font-bold uppercase tracking-wider pb-2 border-b-2 cursor-pointer transition-colors ${
                        activeDiningMenu === menu.id
                          ? 'border-brand-accent text-white'
                          : 'border-transparent text-[#8A8A8A] hover:text-white'
                      }`}
                    >
                      {menu.label}
                    </button>
                  ))}
                </div>

                <div>
                  <span className="text-[9px] font-bold text-brand-accent uppercase tracking-[0.2em] bg-brand-accent/10 border border-brand-accent/20 py-1 px-2.5 rounded-md inline-block">
                    {diningMenus[activeDiningMenu].tag}
                  </span>
                  <h3 className="text-xl sm:text-2xl font-heading text-white mt-4">
                    {diningMenus[activeDiningMenu].title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#A0A0A0] leading-relaxed mt-2.5 max-w-lg">
                    {diningMenus[activeDiningMenu].desc}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap justify-between items-center gap-4 pt-6 border-t border-white/8 mt-6">
                <div className="flex items-center gap-2">
                  <Coffee className="h-4 w-4 text-brand-accent" />
                  <span className="text-sm font-bold text-white font-mono">
                    {diningMenus[activeDiningMenu].price}
                  </span>
                </div>
                <Button
                  type="button"
                  onClick={() => {
                    setConciergeSent(false);
                    setConciergeExperience({
                      category: 'Dining',
                      title: diningMenus[activeDiningMenu].title,
                      price: diningMenus[activeDiningMenu].price,
                    });
                  }}
                  className="bg-transparent border border-white/15 text-white hover:border-brand-accent hover:bg-brand-accent/10 py-5 px-6 rounded-lg text-[10px] font-bold uppercase tracking-[0.18em] cursor-pointer"
                >
                  Reserve Table
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. WELLNESS & SPA OASIS */}
      <section
        ref={spaSectionRef}
        className="w-full bg-[#141414]/92 backdrop-blur-md px-4 sm:px-8 md:px-14 lg:px-16 py-16 md:py-24 border-b border-white/8 relative z-10 text-left"
      >
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-5 flex flex-col justify-center order-2 lg:order-1">
            <span className="text-[10px] font-bold text-brand-accent uppercase tracking-[0.25em] block mb-2">
              WELLNESS &amp; SPA
            </span>
            <h2 className="font-heading text-3xl md:text-5xl font-normal text-white tracking-tight leading-tight mb-7 overflow-hidden">
              <span className="reveal-text block">Breathe. Realign. Reset.</span>
            </h2>

            <div className="flex flex-col gap-3.5">
              {([
                { id: 'massage', label: 'Balinese Ritual Massage', details: '90 Min · Volcanic Hot Stone' },
                { id: 'spring', label: 'Mineral Thermal Hot Springs', details: '60 Min · Coastal Cliff Pool' },
                { id: 'yoga', label: 'Overwater Sunset Yoga Session', details: '75 Min · Master Guidance' },
              ] as const).map((service) => (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => setActiveSpaService(service.id)}
                  className={`border rounded-xl p-4 cursor-pointer transition-all text-left ${
                    activeSpaService === service.id
                      ? 'bg-[#1A1A1A] border-brand-accent/55 text-white'
                      : 'bg-[#141414]/70 border-white/8 text-[#8A8A8A] hover:border-white/15 hover:text-white'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xs sm:text-sm font-semibold block">{service.label}</span>
                    <ChevronRight
                      className={`h-4 w-4 transition-transform ${
                        activeSpaService === service.id ? 'translate-x-1 text-brand-accent' : ''
                      }`}
                    />
                  </div>
                  <span className="text-[11px] block mt-1 opacity-75">{service.details}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#1A1A1A] border border-white/10 rounded-2xl p-5 sm:p-8 flex flex-col md:flex-row gap-6 min-h-[340px] order-1 lg:order-2">
            <div className="flex-1 relative rounded-xl overflow-hidden border border-white/10 min-h-[200px] md:min-h-full select-none">
              <SafeImage
                src={
                  activeSpaService === 'massage'
                    ? 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&q=80&w=700'
                    : activeSpaService === 'spring'
                    ? 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=700'
                    : 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=700'
                }
                alt={spaServices[activeSpaService].title}
                fill
                className="object-cover"
              />
            </div>

            <div className="flex-1 flex flex-col justify-between gap-6">
              <div>
                <span className="text-[9px] font-bold text-brand-accent uppercase tracking-[0.22em] block">
                  {spaServices[activeSpaService].duration}
                </span>
                <h3 className="text-xl font-heading text-white mt-2.5">
                  {spaServices[activeSpaService].title}
                </h3>
                <p className="text-xs sm:text-sm text-[#A0A0A0] leading-relaxed mt-2.5">
                  {spaServices[activeSpaService].desc}
                </p>
              </div>

              <div className="flex justify-between items-center border-t border-white/8 pt-4">
                <div>
                  <span className="text-[9px] text-[#8A8A8A] font-bold uppercase tracking-widest block">
                    SESSION RATE
                  </span>
                  <span className="text-lg font-bold text-white font-mono block mt-0.5">
                    {spaServices[activeSpaService].price}
                  </span>
                </div>
                <Button
                  type="button"
                  onClick={() => {
                    setConciergeSent(false);
                    setConciergeExperience({
                      category: 'Wellness',
                      title: spaServices[activeSpaService].title,
                      price: spaServices[activeSpaService].price,
                    });
                  }}
                  className="bg-brand-accent hover:bg-brand-accent-hover text-white text-[10px] font-bold uppercase tracking-[0.16em] py-4 px-5 rounded-lg cursor-pointer"
                >
                  Book Session
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. BESPOKE EXCURSIONS TIMELINE */}
      <section
        ref={excursionsSectionRef}
        className="w-full bg-[#141414]/95 backdrop-blur-md px-4 sm:px-8 md:px-14 lg:px-16 py-16 md:py-24 border-b border-white/8 relative z-10 text-left"
      >
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12 md:mb-16">
            <span className="text-[10px] font-bold text-brand-accent uppercase tracking-[0.25em] block mb-2">
              BESPOKE EXCURSIONS
            </span>
            <h2 className="font-heading text-3xl md:text-5xl font-normal text-white tracking-tight leading-tight overflow-hidden">
              <span className="reveal-text block">Curate Your Adventure</span>
            </h2>
            <p className="text-xs sm:text-sm text-[#8A8A8A] mt-3">
              From deep-sea coral diving to private helicopter island transfers and sunset yacht charters.
            </p>
          </div>

          <div className="relative max-w-4xl mx-auto">
            <div className="absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-[1.5px] bg-white/10 z-0 hidden md:block">
              <div className="w-full h-full bg-brand-accent origin-top transform scale-y-0 timeline-path-line" />
            </div>

            <div className="space-y-6 md:space-y-14">
              {[
                {
                  icon: Compass,
                  title: 'Deep Sea Coral Reef Diving',
                  desc: 'Guided dives inside protected marine sanctuaries alongside marine naturalists and untouched coral reefs.',
                  duration: '4 Hours',
                  price: '$160 / guest',
                  alignRight: false,
                },
                {
                  icon: Wind,
                  title: 'Helicopter Island Sightseeing',
                  desc: 'A private aerial itinerary gliding above volcanic craters, turquoise atolls, and secluded coastal coves.',
                  duration: '2 Hours',
                  price: '$380 / guest',
                  alignRight: true,
                },
                {
                  icon: Anchor,
                  title: 'Sunset Luxury Yacht Cruise',
                  desc: 'Set sail aboard our 60ft catamaran at golden hour with sommelier pairings and freshly shucked oysters.',
                  duration: '3 Hours',
                  price: '$280 / guest',
                  alignRight: false,
                },
              ].map((excursion, idx) => {
                const Icon = excursion.icon;
                return (
                  <div
                    key={idx}
                    className={`relative flex flex-col md:flex-row items-start md:items-center justify-between w-full group ${
                      excursion.alignRight ? 'md:flex-row-reverse' : ''
                    }`}
                  >
                    <div className="w-full md:w-[45%] bg-[#1A1A1A] border border-white/10 hover:border-brand-accent/40 rounded-2xl p-5 sm:p-6 relative z-10 transition-all">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[9px] font-bold text-brand-accent uppercase tracking-[0.2em]">
                          {excursion.duration}
                        </span>
                        <Icon className="h-4 w-4 text-brand-accent md:hidden" />
                      </div>
                      <h3 className="text-base font-semibold text-white mt-2">{excursion.title}</h3>
                      <p className="text-xs text-[#A0A0A0] leading-relaxed mt-2">{excursion.desc}</p>
                      <div className="flex justify-between items-center mt-4 pt-3 border-t border-white/8">
                        <span className="text-xs font-bold text-white font-mono">{excursion.price}</span>
                        <Link
                          href={`/about?inquiry=${encodeURIComponent(excursion.title)}`}
                          className="text-[10px] font-bold text-brand-accent hover:text-white uppercase tracking-wider flex items-center gap-1"
                        >
                          Inquire <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>

                    <div className="absolute left-1/2 -translate-x-1/2 w-9 h-9 rounded-full bg-[#1A1A1A] border border-white/15 group-hover:border-brand-accent items-center justify-center transition-colors z-10 hidden md:flex">
                      <Icon className="h-4 w-4 text-[#A0A0A0] group-hover:text-brand-accent transition-colors" />
                    </div>

                    <div className="w-[45%] hidden md:block" />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 7. STAY COST & MATCH ESTIMATOR */}
      <section
        ref={calcSectionRef}
        className="w-full bg-[#141414]/92 backdrop-blur-md px-4 sm:px-8 md:px-14 lg:px-16 py-16 md:py-24 border-b border-white/8 relative z-10 text-left"
      >
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-5 flex flex-col">
            <span className="text-[10px] font-bold text-brand-accent uppercase tracking-[0.25em] block mb-2">
              STAY ESTIMATOR
            </span>
            <h3 className="font-heading text-3xl md:text-4xl font-normal text-white leading-tight tracking-tight mb-8 overflow-hidden">
              <span className="reveal-text block">Stay Cost &amp; Match Estimator</span>
            </h3>

            <div className="space-y-7">
              <div>
                <div className="flex justify-between items-baseline mb-2">
                  <label htmlFor="calc-rate" className="text-xs font-semibold text-[#A0A0A0] uppercase tracking-wider">
                    Nightly Budget
                  </label>
                  <span className="text-sm font-bold text-brand-accent font-mono">${calcRate}</span>
                </div>
                <input
                  id="calc-rate"
                  type="range"
                  min="120"
                  max="1500"
                  step="20"
                  value={calcRate}
                  onChange={(e) => setCalcRate(Number(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between text-[10px] text-[#666] font-mono mt-1.5">
                  <span>$120</span>
                  <span>$1,500</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-baseline mb-2">
                  <label htmlFor="calc-nights" className="text-xs font-semibold text-[#A0A0A0] uppercase tracking-wider">
                    Duration of Stay
                  </label>
                  <span className="text-sm font-bold text-brand-accent font-mono">{calcNights} Nights</span>
                </div>
                <input
                  id="calc-nights"
                  type="range"
                  min="1"
                  max="21"
                  value={calcNights}
                  onChange={(e) => setCalcNights(Number(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between text-[10px] text-[#666] font-mono mt-1.5">
                  <span>1 Night</span>
                  <span>21 Nights</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-baseline mb-2">
                  <label htmlFor="calc-guests" className="text-xs font-semibold text-[#A0A0A0] uppercase tracking-wider">
                    Travelers
                  </label>
                  <span className="text-sm font-bold text-brand-accent font-mono">{calcGuests} Guests</span>
                </div>
                <input
                  id="calc-guests"
                  type="range"
                  min="1"
                  max="6"
                  value={calcGuests}
                  onChange={(e) => setCalcGuests(Number(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between text-[10px] text-[#666] font-mono mt-1.5">
                  <span>1 Guest</span>
                  <span>6 Guests</span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#1A1A1A] border border-white/10 rounded-2xl p-6 sm:p-8 flex flex-col justify-between min-h-[340px] md:min-h-[380px] shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-[200px] h-[200px] rounded-full bg-brand-accent/8 blur-[80px] pointer-events-none" />

            <div className="flex flex-wrap justify-between items-start gap-4 pb-4 border-b border-white/8">
              <div>
                <span className="text-[9px] font-bold text-[#8A8A8A] uppercase tracking-[0.2em] block">
                  SUITE TIER MATCH
                </span>
                <span className="text-base sm:text-lg font-heading text-white block mt-1">
                  {matchClassification()}
                </span>
              </div>
              <div className="text-left sm:text-right">
                <span className="text-[9px] font-bold text-[#8A8A8A] uppercase tracking-[0.2em] block">
                  ESTIMATED STAY TOTAL
                </span>
                <span className="text-xl font-bold text-brand-accent font-mono mt-1 block">
                  ${totalStayCost.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="flex-1 flex flex-col justify-end py-6 relative">
              <span className="text-[9px] text-[#73706B] font-bold uppercase tracking-wider mb-3">
                Availability &amp; Seasonal Fit Index
              </span>
              <svg className="w-full h-28 text-brand-accent" viewBox="0 0 500 120" preserveAspectRatio="none">
                <path
                  d={`M 0 100 Q 100 ${100 - calcRate * 0.045} 200 ${80 - calcNights * 1.8} T 400 ${90 - calcGuests * 7} T 500 108`}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.5"
                  strokeWidth="2.5"
                />
                <path
                  d={`M 0 100 Q 100 ${100 - calcRate * 0.045} 200 ${80 - calcNights * 1.8} T 400 ${90 - calcGuests * 7} T 500 108 L 500 120 L 0 120 Z`}
                  fill="url(#calc-grad)"
                  opacity="0.16"
                />
                <defs>
                  <linearGradient id="calc-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#B9784F" />
                    <stop offset="100%" stopColor="transparent" />
                  </linearGradient>
                </defs>
              </svg>
            </div>

            <div className="flex flex-wrap justify-between items-center gap-4 pt-4 border-t border-white/8 text-xs font-medium">
              <div className="flex items-center gap-2 text-[#A0A0A0]">
                <Globe className="h-4 w-4 text-brand-accent shrink-0" />
                <span>Match Availability:</span>
                <span className="text-white font-bold font-mono">
                  {Math.min(98, Math.max(54, Math.round(94 - calcNights * 1.2 - calcRate * 0.015)))}%
                </span>
              </div>
              <Button
                type="button"
                onClick={() =>
                  router.push(`/resorts?maxPrice=${calcRate}&guests=${calcGuests}`)
                }
                className="bg-brand-accent hover:bg-brand-accent-hover text-white px-5 py-2.5 rounded-lg text-[10px] font-bold uppercase tracking-[0.16em] cursor-pointer"
              >
                Match Properties
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 8. NUMERICAL TRUST BAND */}
      <section
        ref={statsSectionRef}
        className="w-full bg-[#0D0D0D]/92 backdrop-blur-md px-4 sm:px-8 md:px-14 lg:px-16 py-14 md:py-16 border-b border-white/8 relative z-10 select-none"
      >
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-8 sm:gap-10">
          <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
            <span className="text-4xl md:text-5xl font-light text-white tracking-tight font-mono leading-none">
              98.2%
            </span>
            <span className="text-[10px] font-bold text-[#8A8A8A] uppercase tracking-[0.24em] mt-3">
              GUEST SATISFACTION
            </span>
          </div>
          <div className="flex flex-col items-center sm:items-start text-center sm:text-left border-y sm:border-y-0 sm:border-x border-white/10 py-6 sm:py-0 sm:px-10">
            <span className="text-4xl md:text-5xl font-light text-white tracking-tight font-mono leading-none">
              15+
            </span>
            <span className="text-[10px] font-bold text-[#8A8A8A] uppercase tracking-[0.24em] mt-3">
              YEARS HOSTING
            </span>
          </div>
          <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
            <span className="text-4xl md:text-5xl font-light text-white tracking-tight font-mono leading-none">
              42
            </span>
            <span className="text-[10px] font-bold text-[#8A8A8A] uppercase tracking-[0.24em] mt-3">
              HOSPITALITY AWARDS
            </span>
          </div>
        </div>
      </section>

      {/* 9. LIGHT ALTERNATING EDITORIAL BAND */}
      <section
        ref={featuresSectionRef}
        className="w-full bg-[#F6F4F2] text-[#141414] px-4 sm:px-8 md:px-14 lg:px-16 py-16 md:py-24 border-b border-black/10 relative z-10 text-left"
      >
        <div className="max-w-7xl mx-auto">
          <div className="max-w-3xl mb-12 md:mb-16">
            <span className="text-[10px] font-bold text-brand-accent uppercase tracking-[0.25em] block mb-2">
              WHY BOOK WITH US
            </span>
            <h2 className="font-heading text-3xl md:text-5xl font-normal tracking-tight leading-tight text-[#141414] overflow-hidden">
              <span className="reveal-text block">Quiet Luxury Meets Seamless Convenience</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12">
            {[
              {
                icon: Shield,
                title: 'Best Rate Guarantee',
                desc: 'Book directly with verified property rates and transparent tax breakdowns with zero hidden resort surcharges.',
              },
              {
                icon: Clock,
                title: 'Flexible Cancellation',
                desc: 'Plans evolve. Enjoy 100% refundable cancellations up to 7 days prior to check-in with clear tiered protection.',
              },
              {
                icon: Headphones,
                title: '24/7 Concierge Support',
                desc: 'Dedicated hospitality hosts available around the clock for private transfers, dining, and tailored excursions.',
              },
            ].map(({ icon: Icon, title, desc }, idx) => (
              <div key={idx} className="flex flex-col items-start border-t border-black/10 pt-7 group">
                <div className="w-11 h-11 rounded-xl bg-white border border-black/8 flex items-center justify-center mb-5 group-hover:border-brand-accent/40 transition-colors shadow-xs">
                  <Icon className="h-5 w-5 text-brand-accent stroke-[1.6]" />
                </div>
                <h3 className="text-base font-bold text-[#141414] mb-2.5">{title}</h3>
                <p className="text-xs sm:text-sm leading-relaxed text-[#57534E]">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 10. REGIONAL DESTINATIONS CAROUSEL */}
      <section
        ref={destinationSectionRef}
        className="w-full bg-[#141414]/92 backdrop-blur-md px-4 sm:px-8 md:px-14 lg:px-16 py-16 md:py-24 border-b border-white/8 relative z-10"
      >
        <div className="max-w-7xl mx-auto flex flex-col text-left">
          <div className="flex items-end justify-between mb-10 md:mb-12 gap-4">
            <div>
              <span className="text-[10px] font-bold text-brand-accent uppercase tracking-[0.25em] block mb-2">
                DESTINATIONS
              </span>
              <h2 className="font-heading text-3xl md:text-5xl font-normal text-white tracking-tight leading-tight overflow-hidden">
                <span className="reveal-text block">Explore Regional Escapes</span>
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                aria-label="Scroll destinations left"
                onClick={() => scrollCarousel(destScrollRef, 'left')}
                className="p-2.5 rounded-full border border-white/12 bg-white/5 hover:bg-white/10 text-white transition-all active:scale-95 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Scroll destinations right"
                onClick={() => scrollCarousel(destScrollRef, 'right')}
                className="p-2.5 rounded-full border border-white/12 bg-white/5 hover:bg-white/10 text-white transition-all active:scale-95 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            ref={destScrollRef}
            className="flex gap-5 overflow-x-auto pb-4 scrollbar-none scroll-smooth snap-x snap-mandatory"
          >
            {[
              { name: 'Maldives', count: 'Overwater Atolls', img: 'https://images.unsplash.com/photo-1506929562872-bb421503ef21?auto=format&fit=crop&q=80&w=600' },
              { name: 'Bali', count: 'Tropical Retreats', img: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&q=80&w=600' },
              { name: 'Santorini', count: 'Aegean Caldera', img: 'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&q=80&w=600' },
              { name: 'Aspen', count: 'Alpine Chalets', img: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&q=80&w=600' },
              { name: 'Amalfi Coast', count: 'Coastal Cliffs', img: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&q=80&w=600' },
              { name: 'Kyoto', count: 'Forest Sanctuaries', img: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&q=80&w=600' },
            ].map((dest, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => router.push(`/resorts?query=${encodeURIComponent(dest.name)}`)}
                className="snap-start relative shrink-0 w-[230px] sm:w-[260px] md:w-[280px] h-[320px] sm:h-[340px] rounded-2xl overflow-hidden cursor-pointer group border border-white/10 text-left"
              >
                <SafeImage
                  src={dest.img}
                  alt={dest.name}
                  fill
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0D0D0D]/85 via-[#0D0D0D]/15 to-transparent" />
                <div className="absolute bottom-6 left-6 right-6 text-white">
                  <h3 className="text-lg font-heading tracking-wide">{dest.name}</h3>
                  <span className="text-[10px] text-brand-accent font-bold block mt-1 uppercase tracking-[0.2em]">
                    {dest.count}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 11. GUEST STORIES / TESTIMONIALS */}
      <section
        ref={testimonialSectionRef}
        className="w-full bg-[#141414]/95 backdrop-blur-md px-4 sm:px-8 md:px-14 lg:px-16 py-16 md:py-24 border-b border-white/8 relative z-10"
      >
        <div className="max-w-4xl mx-auto flex flex-col items-center text-center">
          <Quote className="h-9 w-9 text-brand-accent/35 mb-6" />
          <p className="font-heading text-xl sm:text-2xl md:text-3xl italic leading-relaxed text-white font-normal min-h-[96px]">
            &ldquo;{currentTestimonial.quote}&rdquo;
          </p>
          <div className="mt-8 flex flex-col items-center">
            <div className="w-11 h-11 rounded-full bg-brand-accent/15 border border-brand-accent/30 flex items-center justify-center mb-3">
              <span className="text-xs font-bold text-brand-accent font-mono">
                {currentTestimonial.initials}
              </span>
            </div>
            <span className="text-sm font-semibold text-white tracking-wide">
              {currentTestimonial.name}
            </span>
            <span className="text-[10px] text-[#8A8A8A] uppercase tracking-[0.2em] mt-1">
              {currentTestimonial.role}
            </span>
          </div>

          <div className="flex items-center gap-3 mt-8">
            <button
              type="button"
              aria-label="Previous testimonial"
              onClick={() =>
                setActiveTestimonial((prev) => (prev - 1 + TESTIMONIALS.length) % TESTIMONIALS.length)
              }
              className="p-2 rounded-full border border-white/10 text-[#8A8A8A] hover:text-white hover:border-white/25 transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <div className="flex items-center gap-2">
              {TESTIMONIALS.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`View testimonial ${idx + 1}`}
                  onClick={() => setActiveTestimonial(idx)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === activeTestimonial ? 'w-6 bg-brand-accent' : 'w-2 bg-white/20 hover:bg-white/40'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              aria-label="Next testimonial"
              onClick={() =>
                setActiveTestimonial((prev) => (prev + 1) % TESTIMONIALS.length)
              }
              className="p-2 rounded-full border border-white/10 text-[#8A8A8A] hover:text-white hover:border-white/25 transition-colors cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 12. NEWSLETTER CTA BAND */}
      <section
        ref={newsletterSectionRef}
        className="w-full bg-[#0D0D0D]/95 backdrop-blur-md px-4 sm:px-8 md:px-14 lg:px-16 py-16 md:py-20 relative z-10 text-left"
      >
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="max-w-lg">
            <h3 className="font-heading text-2xl sm:text-3xl md:text-4xl text-white leading-tight tracking-tight overflow-hidden">
              <span className="reveal-text block">Ready for your next escape?</span>
            </h3>
            <p className="text-xs sm:text-sm text-[#8A8A8A] mt-3">
              Subscribe to receive secret villa openings, members-only seasonal rates, and destination guides.
            </p>
          </div>

          {isSubscribed ? (
            <div className="flex items-center gap-3 bg-[#1A1A1A] border border-emerald-500/30 rounded-xl px-5 py-4 max-w-md w-full animate-fade-in">
              <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                <Check className="h-4 w-4" />
              </div>
              <div>
                <span className="block text-xs font-bold text-white">Successfully Subscribed</span>
                <span className="block text-[11px] text-[#8A8A8A]">
                  Welcome to bookme.com Private Dispatch.
                </span>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubscribe}
              className="flex w-full lg:w-auto items-center bg-[#1A1A1A] border border-white/12 focus-within:border-brand-accent rounded-xl p-1.5 shadow-xl max-w-md transition-colors"
            >
              <div className="flex items-center gap-2.5 flex-1 pl-3 min-w-0">
                <Send className="h-4 w-4 text-[#8A8A8A] shrink-0" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email address"
                  aria-label="Email address for private dispatch"
                  className="bg-transparent text-white outline-none text-xs sm:text-sm w-full font-medium placeholder:text-[#555] border-none p-0"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={subscribing}
                className="bg-brand-accent hover:bg-brand-accent-hover text-white font-bold text-[10px] uppercase tracking-wider px-5 py-3 rounded-lg shrink-0 transition-all disabled:opacity-50 cursor-pointer"
              >
                {subscribing ? <Loader2 className="h-4 w-4 animate-spin text-white" /> : 'Subscribe'}
              </button>
            </form>
          )}
        </div>
      </section>

      {/* MODAL: FLOATING CARD LIGHTBOX */}
      {selectedCard && (
        <div
          onClick={() => setSelectedCard(null)}
          className="fixed inset-0 bg-[#0D0D0D]/90 backdrop-blur-md z-50 flex items-center justify-center p-4 cursor-zoom-out animate-modal-fade"
        >
          <div
            className="relative max-w-3xl w-full rounded-2xl border border-white/12 overflow-hidden bg-[#1A1A1A] shadow-2xl flex flex-col cursor-default animate-modal-zoom"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative w-full h-[260px] sm:h-[400px]">
              <SafeImage
                src={selectedCard.src}
                alt={selectedCard.title}
                fill
                className="object-cover"
              />
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setSelectedCard(null)}
                className="absolute top-4 right-4 bg-[#141414]/85 border border-white/15 p-2.5 rounded-full text-white hover:text-brand-accent transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-white/8 bg-[#141414]">
              <div>
                <span className="text-[10px] font-bold text-brand-accent uppercase tracking-widest">
                  {selectedCard.subtitle}
                </span>
                <h3 className="text-xl font-heading text-white mt-1">{selectedCard.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  const q = selectedCard.query;
                  setSelectedCard(null);
                  router.push(`/resorts?query=${encodeURIComponent(q)}`);
                }}
                className="bg-brand-accent hover:bg-brand-accent-hover text-white text-xs font-bold uppercase tracking-wider px-5 py-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                Explore {selectedCard.query} <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CONCIERGE EXPERIENCE REQUEST (DINING / SPA) */}
      {conciergeExperience && (
        <div
          onClick={() => setConciergeExperience(null)}
          className="fixed inset-0 bg-[#0D0D0D]/85 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-modal-fade"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#1A1A1A] border border-white/12 rounded-2xl p-6 sm:p-8 max-w-md w-full space-y-5 shadow-2xl animate-modal-zoom relative"
          >
            <button
              type="button"
              aria-label="Close concierge request modal"
              onClick={() => setConciergeExperience(null)}
              className="absolute top-4 right-4 text-[#8A8A8A] hover:text-white p-1.5 rounded-lg cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div>
              <span className="text-[10px] font-bold text-brand-accent uppercase tracking-[0.22em] flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" /> {conciergeExperience.category} Concierge
              </span>
              <h3 className="font-heading text-2xl text-white mt-1">{conciergeExperience.title}</h3>
              <p className="text-xs text-[#8A8A8A] mt-1 font-mono">{conciergeExperience.price}</p>
            </div>

            {conciergeSent ? (
              <div className="p-5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-center space-y-2">
                <Check className="h-6 w-6 text-emerald-400 mx-auto" />
                <p className="text-xs font-semibold text-white">
                  Request logged with our concierge desk.
                </p>
                <p className="text-[11px] text-[#A0A0A0]">
                  We will send private availability slots shortly.
                </p>
              </div>
            ) : (
              <form onSubmit={handleConciergeSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A] mb-1.5">
                    Guest Email
                  </label>
                  <input
                    type="email"
                    required
                    value={conciergeEmail}
                    onChange={(e) => setConciergeEmail(e.target.value)}
                    placeholder={session?.user?.email || 'guest@example.com'}
                    className="w-full rounded-xl bg-white/[0.04] border border-white/10 px-4 py-3 text-white outline-none focus:border-brand-accent"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A] mb-1.5">
                    Preferred Date &amp; Notes
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={conciergeNotes}
                    onChange={(e) => setConciergeNotes(e.target.value)}
                    placeholder="Share preferred resort, seating time, or dietary/wellness preferences..."
                    className="w-full rounded-xl bg-white/[0.04] border border-white/10 px-4 py-3 text-white outline-none focus:border-brand-accent resize-none"
                  />
                </div>
                <div className="flex gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setConciergeExperience(null);
                      router.push('/resorts');
                    }}
                    className="flex-1 py-3 rounded-xl border border-white/12 text-[#D6D3CE] hover:text-white font-bold uppercase tracking-wider text-[10px] cursor-pointer"
                  >
                    Browse Resorts
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 rounded-xl bg-brand-accent hover:bg-brand-accent-hover text-white font-bold uppercase tracking-wider text-[10px] cursor-pointer"
                  >
                    Send Request
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
