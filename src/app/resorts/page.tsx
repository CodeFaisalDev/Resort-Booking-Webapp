'use client';
import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import SafeImage from '@/components/SafeImage';
import {
  Compass,
  MapPin,
  Star,
  Search,
  Layers,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Users,
  SlidersHorizontal,
  DollarSign,
  X,
  Sparkles,
  ChevronDown,
  Grid3X3,
  LayoutList,
  Heart,
  Palmtree,
  Mountain,
  Waves,
  Trees,
  Calendar,
} from 'lucide-react';
import { ResortGridSkeleton } from '@/components/SkeletonLoaders';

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
  location: string;
  latitude: number;
  longitude: number;
  description: string;
  rating: number;
  images: string[];
  rooms: Room[];
}

function getPageWindow(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | 'ellipsis')[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push('ellipsis');
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

interface ResortsInitialParams {
  searchKey: string;
  query: string;
  type: string;
  maxPrice: number;
  guests: number;
  checkIn: string;
  checkOut: string;
}

function ResortsBrowseContent({
  searchKey,
  query: initialQuery,
  type: initialType,
  maxPrice: initialMaxPrice,
  guests: initialGuests,
  checkIn: initialCheckIn,
  checkOut: initialCheckOut,
}: ResortsInitialParams) {
  const router = useRouter();
  const { data: session } = useSession();

  const [resorts, setResorts] = useState<Resort[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialType);
  const [expandedResortId, setExpandedResortId] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [priceRange, setPriceRange] = useState<[number, number]>([
    0,
    initialMaxPrice > 0 ? Math.min(2000, Math.round(initialMaxPrice)) : 2000,
  ]);
  const [minRating, setMinRating] = useState(0);
  const [minGuests, setMinGuests] = useState(initialGuests);
  const [sortBy, setSortBy] = useState<'rating' | 'price-low' | 'price-high' | 'name'>('rating');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [imgIndices, setImgIndices] = useState<Record<string, number>>({});
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    const loadFavorites = async () => {
      try {
        const res = await fetch('/api/favorites');
        if (res.ok) {
          const data = await res.json();
          if (data.favoriteIds) setLikedIds(new Set(data.favoriteIds));
        }
      } catch (e) {
        console.error('Error fetching favorites:', e);
      }
    };
    if (session) loadFavorites();
  }, [session]);

  useEffect(() => {
    const loadAllResorts = async () => {
      try {
        const res = await fetch(
          `/api/resorts?page=${page}&limit=12&query=${encodeURIComponent(initialQuery)}&type=${encodeURIComponent(selectedCategory)}`
        );
        const data = await res.json();
        if (res.ok) {
          setResorts(data.resorts || []);
          setTotal(data.total || 0);
          setTotalPages(data.totalPages || 1);
        }
      } catch (e) {
        console.error('Error browsing resorts:', e);
      } finally {
        setLoading(false);
      }
    };
    loadAllResorts();
  }, [initialQuery, page, selectedCategory]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    const params = new URLSearchParams(searchKey);
    if (searchQuery.trim()) {
      params.set('query', searchQuery.trim());
    } else {
      params.delete('query');
    }
    router.replace(`/resorts?${params.toString()}`);
  };

  const getResortPriceRange = (r: Resort) => {
    if (!r.rooms || r.rooms.length === 0) return { min: 0, max: 0 };
    const prices = r.rooms.map((room) => Number(room.roomType.basePrice));
    return { min: Math.min(...prices), max: Math.max(...prices) };
  };

  const getMaxOccupancy = (r: Resort) => {
    if (!r.rooms || r.rooms.length === 0) return 0;
    return Math.max(...r.rooms.map((room) => room.roomType.maxOccupency));
  };

  const getUniqueRoomTypes = (rooms: Room[]) => {
    const seen = new Map<string, RoomType>();
    rooms.forEach((r) => {
      if (!seen.has(r.roomType.id)) seen.set(r.roomType.id, r.roomType);
    });
    return Array.from(seen.values());
  };

  const buildBookUrl = (resortId: string) => {
    const params = new URLSearchParams();
    if (initialCheckIn) params.set('checkIn', initialCheckIn);
    if (initialCheckOut) params.set('checkOut', initialCheckOut);
    if (minGuests > 0) params.set('guests', String(minGuests));
    const qs = params.toString();
    return qs ? `/book/${resortId}?${qs}` : `/book/${resortId}`;
  };

  const filteredResorts = useMemo(() => {
    let list = [...resorts];
    list = list.filter((r) => {
      const p = getResortPriceRange(r);
      if (r.rooms.length === 0) return true;
      return p.min <= priceRange[1] && p.max >= priceRange[0];
    });
    if (minRating > 0) {
      list = list.filter((r) => r.rating >= minRating);
    }
    if (minGuests > 0) {
      list = list.filter((r) => r.rooms.length === 0 || getMaxOccupancy(r) >= minGuests);
    }
    if (sortBy === 'rating') list.sort((a, b) => b.rating - a.rating);
    else if (sortBy === 'price-low') list.sort((a, b) => getResortPriceRange(a).min - getResortPriceRange(b).min);
    else if (sortBy === 'price-high') list.sort((a, b) => getResortPriceRange(b).max - getResortPriceRange(a).max);
    else if (sortBy === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [resorts, priceRange, minRating, minGuests, sortBy]);

  const getImgIdx = (id: string) => imgIndices[id] || 0;
  const nextImg = (id: string, imgTotal: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setImgIndices((prev) => ({ ...prev, [id]: ((prev[id] || 0) + 1) % imgTotal }));
  };
  const prevImg = (id: string, imgTotal: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setImgIndices((prev) => ({ ...prev, [id]: ((prev[id] || 0) - 1 + imgTotal) % imgTotal }));
  };

  const toggleLike = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!session) {
      router.push('/login?callbackUrl=' + encodeURIComponent(window.location.pathname));
      return;
    }

    setLikedIds((prev) => {
      const s = new Set(prev);
      if (s.has(id)) s.delete(id);
      else s.add(id);
      return s;
    });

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
        setLikedIds(new Set(data.favoriteIds));
      }
    } catch (err) {
      console.error('Error toggling favorite:', err);
    }
  };

  const categories = [
    { id: 'all', label: 'All Stays', icon: Compass },
    { id: 'tropical', label: 'Tropical', icon: Palmtree },
    { id: 'alpine', label: 'Alpine', icon: Mountain },
    { id: 'coastal', label: 'Coastal', icon: Waves },
    { id: 'forest', label: 'Forest Eco', icon: Trees },
  ];

  const ratingOptions = [
    { value: 0, label: 'Any' },
    { value: 3, label: '3+' },
    { value: 4, label: '4+' },
    { value: 4.5, label: '4.5+' },
  ];

  const activeFiltersCount =
    (minRating > 0 ? 1 : 0) +
    (priceRange[0] > 0 || priceRange[1] < 2000 ? 1 : 0) +
    (minGuests > 0 ? 1 : 0);

  const resetAllFilters = () => {
    setPriceRange([0, 2000]);
    setMinRating(0);
    setMinGuests(0);
    setSearchQuery('');
    setSelectedCategory('all');
    setPage(1);
    router.replace('/resorts');
  };

  return (
    <div className="w-full min-h-screen bg-[#141414] text-[#E5E5E5] relative overflow-x-clip">
      <div className="absolute top-[10%] left-[-15%] w-[500px] h-[500px] bg-brand-accent/5 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[30%] right-[-15%] w-[500px] h-[500px] bg-brand-accent/5 rounded-full blur-[140px] pointer-events-none" />

      {/* HERO HEADER */}
      <section className="pt-28 sm:pt-32 pb-8 sm:pb-12 px-4 sm:px-8 text-center space-y-5 relative z-10 max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 rounded-full bg-brand-accent/10 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-brand-accent border border-brand-accent/25">
          <Compass className="h-3.5 w-3.5" />
          <span>Global Resort Collection</span>
        </div>
        <h1 className="font-heading text-3xl sm:text-5xl lg:text-6xl font-normal tracking-tight text-white leading-tight">
          Discover Your Next Escape
        </h1>
        <p className="mx-auto max-w-xl text-[#A0A0A0] text-xs sm:text-sm leading-relaxed">
          Explore curated luxury resorts across oceans, cliffs, and alpine ridges. Compare suite categories and reserve with transparent pricing.
        </p>

        {/* Search Bar */}
        <form
          onSubmit={handleSearchSubmit}
          className="mx-auto max-w-2xl bg-[#1A1A1A] border border-white/10 rounded-2xl sm:rounded-full p-2 sm:p-1.5 shadow-2xl flex flex-col sm:flex-row items-stretch sm:items-center gap-2 focus-within:border-brand-accent/50 transition-colors w-full"
        >
          <div className="flex items-center gap-2.5 pl-3 sm:pl-4 flex-1 py-1.5 sm:py-0">
            <Search className="h-4 w-4 text-[#73706B] shrink-0" />
            <input
              type="text"
              placeholder="Search resorts, islands, cities..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent text-xs sm:text-sm text-white outline-none w-full placeholder-[#666] font-medium"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search query"
                onClick={() => {
                  setSearchQuery('');
                  const params = new URLSearchParams(searchKey);
                  params.delete('query');
                  router.replace(`/resorts?${params.toString()}`);
                }}
                className="text-[#73706B] hover:text-white p-1 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="bg-brand-accent hover:bg-brand-accent-hover text-white font-bold text-[11px] uppercase tracking-wider px-6 py-3 rounded-xl sm:rounded-full transition-all shrink-0 cursor-pointer text-center"
          >
            Search Collection
          </button>
        </form>

        {/* Active Stay Context Pills */}
        {(initialCheckIn || initialCheckOut || minGuests > 0 || priceRange[1] < 2000) && (
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-[10px]">
            {(initialCheckIn || initialCheckOut) && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[#D6D3CE]">
                <Calendar className="h-3 w-3 text-brand-accent" />
                {initialCheckIn || 'Flexible'} &rarr; {initialCheckOut || 'Flexible'}
              </span>
            )}
            {minGuests > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[#D6D3CE]">
                <Users className="h-3 w-3 text-brand-accent" />
                {minGuests}+ Guests
              </span>
            )}
            {priceRange[1] < 2000 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[#D6D3CE]">
                <DollarSign className="h-3 w-3 text-brand-accent" />
                Up to ${priceRange[1]}/night
              </span>
            )}
            <button
              type="button"
              onClick={resetAllFilters}
              className="text-brand-accent hover:text-white font-semibold uppercase tracking-wider px-2 py-1 cursor-pointer"
            >
              Reset
            </button>
          </div>
        )}
      </section>

      {/* STICKY TOOLBAR (Docks neatly beneath fixed Navbar) */}
      <div className="sticky top-[62px] md:top-[68px] z-30 bg-[#141414]/95 backdrop-blur-xl border-y border-white/8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Category pills - labels always visible */}
            <div className="flex gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none flex-1">
              {categories.map((cat) => {
                const Icon = cat.icon;
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setLoading(true);
                      setSelectedCategory(cat.id);
                      setPage(1);
                    }}
                    className={`px-3.5 py-2 rounded-full border text-[10px] font-bold uppercase tracking-wider shrink-0 transition-all flex items-center gap-1.5 cursor-pointer ${
                      active
                        ? 'border-brand-accent/50 bg-brand-accent/15 text-brand-accent'
                        : 'border-white/8 bg-transparent text-[#A0A0A0] hover:border-white/20 hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowFilters(!showFilters)}
                className={`relative flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  showFilters || activeFiltersCount > 0
                    ? 'border-brand-accent/50 bg-brand-accent/15 text-brand-accent'
                    : 'border-white/10 bg-white/5 text-[#A0A0A0] hover:text-white'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Filters</span>
                {activeFiltersCount > 0 && (
                  <span className="bg-brand-accent text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full leading-none">
                    {activeFiltersCount}
                  </span>
                )}
              </button>

              <div className="relative">
                <select
                  aria-label="Sort resorts"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'rating' | 'price-low' | 'price-high' | 'name')}
                  className="appearance-none bg-white/5 border border-white/10 text-[10px] font-bold uppercase tracking-wider text-[#E5E5E5] px-3.5 py-2 pr-8 rounded-full outline-none cursor-pointer hover:border-white/20 transition-all"
                >
                  <option value="rating">Top Rated</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="name">Name: A to Z</option>
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-[#8A8A8A] pointer-events-none" />
              </div>

              <div className="hidden sm:flex border border-white/10 rounded-full overflow-hidden">
                <button
                  type="button"
                  aria-label="Grid view"
                  onClick={() => setViewMode('grid')}
                  className={`p-2 transition-all cursor-pointer ${
                    viewMode === 'grid' ? 'bg-white/10 text-white' : 'text-[#666] hover:text-white'
                  }`}
                >
                  <Grid3X3 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="List view"
                  onClick={() => setViewMode('list')}
                  className={`p-2 transition-all cursor-pointer ${
                    viewMode === 'list' ? 'bg-white/10 text-white' : 'text-[#666] hover:text-white'
                  }`}
                >
                  <LayoutList className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Expanded Filter Panel */}
        {showFilters && (
          <div className="border-t border-white/8 bg-[#1A1A1A]/95 backdrop-blur-md animate-fade-in">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-end">
              {/* Budget Range */}
              <div className="space-y-2 sm:col-span-2 lg:col-span-1">
                <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-widest text-[#8A8A8A]">
                  <span>Max Nightly Rate</span>
                  <span className="text-brand-accent font-mono">
                    ${priceRange[1]}
                    {priceRange[1] >= 2000 ? '+' : ''}
                  </span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={2000}
                  step={50}
                  value={priceRange[1]}
                  onChange={(e) => setPriceRange([priceRange[0], Number(e.target.value)])}
                  className="w-full"
                />
                <div className="flex justify-between text-[10px] text-[#666] font-mono">
                  <span>$100</span>
                  <span>$2,000+</span>
                </div>
              </div>

              {/* Minimum Rating */}
              <div className="space-y-2">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-[#8A8A8A]">
                  Minimum Rating
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {ratingOptions.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setMinRating(opt.value)}
                      className={`px-3 py-1.5 rounded-lg border text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                        minRating === opt.value
                          ? 'border-brand-accent/50 bg-brand-accent/15 text-brand-accent'
                          : 'border-white/8 text-[#A0A0A0] hover:text-white hover:border-white/20'
                      }`}
                    >
                      {opt.value > 0 && <Star className="h-2.5 w-2.5 fill-current" />}
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Minimum Guests */}
              <div className="space-y-2">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-[#8A8A8A]">
                  Min Suite Capacity
                </label>
                <div className="flex gap-1.5">
                  {[0, 2, 4, 6].map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setMinGuests(g)}
                      className={`px-3 py-1.5 rounded-lg border text-[10px] font-bold transition-all cursor-pointer ${
                        minGuests === g
                          ? 'border-brand-accent/50 bg-brand-accent/15 text-brand-accent'
                          : 'border-white/8 text-[#A0A0A0] hover:text-white hover:border-white/20'
                      }`}
                    >
                      {g === 0 ? 'Any' : `${g}+`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-start lg:justify-end">
                {activeFiltersCount > 0 && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-rose-400 hover:text-rose-300 transition-colors cursor-pointer py-2"
                  >
                    <X className="h-3.5 w-3.5" />
                    Clear All Filters
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MAIN CONTENT */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8 relative z-10 pb-24">
        <div className="flex flex-wrap justify-between items-center gap-2 text-[10px] text-[#8A8A8A] uppercase tracking-[0.2em] font-bold select-none">
          <span>
            Showing {filteredResorts.length} of {total} properties
          </span>
          <span className="font-mono">
            Page {page} of {totalPages}
          </span>
        </div>

        {loading ? (
          <ResortGridSkeleton count={6} />
        ) : filteredResorts.length === 0 ? (
          <div className="text-center py-20 px-6 bg-[#1A1A1A] border border-white/8 rounded-2xl space-y-4">
            <Compass className="h-10 w-10 text-brand-accent mx-auto opacity-60" />
            <h3 className="font-heading text-2xl text-white">No Properties Matched</h3>
            <p className="text-[#8A8A8A] text-xs sm:text-sm max-w-md mx-auto">
              Try widening your nightly budget, guest capacity, or switching destination categories.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-2 px-5 py-2.5 rounded-xl bg-brand-accent hover:bg-brand-accent-hover text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'
                : 'flex flex-col gap-5'
            }
          >
            {filteredResorts.map((r) => {
              const images =
                r.images && r.images.length > 0
                  ? r.images
                  : ['https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&q=80&w=600'];
              const imgIdx = getImgIdx(r.id);
              const prices = getResortPriceRange(r);
              const uniqueTypes = getUniqueRoomTypes(r.rooms);
              const isExpanded = expandedResortId === r.id;
              const isLiked = likedIds.has(r.id);

              if (viewMode === 'list') {
                return (
                  <div
                    key={r.id}
                    className="group flex flex-col sm:flex-row rounded-2xl border border-white/8 bg-[#1A1A1A] overflow-hidden hover:border-brand-accent/35 transition-all duration-300 shadow-lg"
                  >
                    <div className="relative w-full sm:w-72 h-52 sm:h-auto shrink-0 overflow-hidden">
                      <SafeImage
                        src={images[imgIdx]}
                        alt={r.name}
                        fill
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#141414]/60 via-transparent to-transparent" />
                      {images.length > 1 && (
                        <>
                          <button
                            type="button"
                            aria-label="Previous image"
                            onClick={(e) => prevImg(r.id, images.length, e)}
                            className="absolute left-2.5 top-1/2 -translate-y-1/2 bg-black/65 text-white rounded-full p-1.5 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            aria-label="Next image"
                            onClick={(e) => nextImg(r.id, images.length, e)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 bg-black/65 text-white rounded-full p-1.5 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        aria-label="Save favorite"
                        onClick={(e) => toggleLike(r.id, e)}
                        className="absolute top-3 right-3 bg-[#141414]/80 p-2 rounded-full border border-white/10 cursor-pointer"
                      >
                        <Heart
                          className={`h-4 w-4 transition-all ${
                            isLiked ? 'fill-brand-accent text-brand-accent' : 'text-white/75 hover:text-white'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="flex-1 p-5 sm:p-6 flex flex-col justify-between gap-4 min-w-0">
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="font-heading text-xl text-white truncate">{r.name}</h3>
                            <div className="flex items-center gap-1.5 text-xs text-[#8A8A8A] mt-1">
                              <MapPin className="h-3.5 w-3.5 text-brand-accent shrink-0" />
                              <span className="truncate">{r.location}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 bg-[#141414] px-2.5 py-1 rounded-full text-[11px] font-bold text-brand-accent border border-white/10 shrink-0 font-mono">
                            <Star className="h-3 w-3 fill-brand-accent" />
                            {r.rating.toFixed(1)}
                          </div>
                        </div>
                        <p className="text-xs text-[#A0A0A0] leading-relaxed line-clamp-2 mt-3">
                          {r.description}
                        </p>
                        <div className="flex flex-wrap gap-1.5 mt-3">
                          {uniqueTypes.slice(0, 4).map((rt) => (
                            <span
                              key={rt.id}
                              className="bg-white/[0.04] border border-white/8 rounded-full px-2.5 py-1 text-[10px] font-medium text-[#C2BEB8]"
                            >
                              {rt.name}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/8">
                        <div>
                          <span className="text-lg font-bold text-brand-accent font-mono">
                            ${prices.min}
                          </span>
                          {prices.min !== prices.max && (
                            <span className="text-xs text-[#8A8A8A] font-mono"> – ${prices.max}</span>
                          )}
                          <span className="text-[10px] text-[#8A8A8A] font-semibold uppercase ml-1">
                            / night
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => router.push(`/resorts/${r.id}`)}
                            className="rounded-xl border border-white/12 hover:border-brand-accent/50 text-[#D6D3CE] hover:text-white font-bold text-[10px] uppercase tracking-wider px-4 py-2.5 transition-all cursor-pointer"
                          >
                            Details
                          </button>
                          <button
                            type="button"
                            onClick={() => router.push(buildBookUrl(r.id))}
                            className="rounded-xl bg-brand-accent hover:bg-brand-accent-hover text-white font-bold text-[10px] uppercase tracking-wider px-4 py-2.5 flex items-center gap-1.5 transition-all cursor-pointer"
                          >
                            Reserve <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={r.id}
                  className="group rounded-2xl overflow-hidden border border-white/8 bg-[#1A1A1A] shadow-lg hover:border-brand-accent/35 transition-all duration-300 flex flex-col"
                >
                  <div className="relative h-56 overflow-hidden">
                    <SafeImage
                      src={images[imgIdx]}
                      alt={r.name}
                      fill
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#141414]/90 via-transparent to-transparent" />

                    {images.length > 1 && (
                      <>
                        <button
                          type="button"
                          aria-label="Previous image"
                          onClick={(e) => prevImg(r.id, images.length, e)}
                          className="absolute left-2.5 top-1/2 -translate-y-1/2 bg-black/65 backdrop-blur-sm text-white rounded-full p-1.5 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="Next image"
                          onClick={(e) => nextImg(r.id, images.length, e)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 bg-black/65 backdrop-blur-sm text-white rounded-full p-1.5 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                        <div className="absolute bottom-3 right-3 flex gap-1">
                          {images.slice(0, 5).map((_, i) => (
                            <span
                              key={i}
                              className={`h-1.5 rounded-full transition-all ${
                                i === imgIdx ? 'bg-white w-3' : 'bg-white/40 w-1.5'
                              }`}
                            />
                          ))}
                        </div>
                      </>
                    )}

                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <div className="bg-[#141414]/90 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10 text-[10px] font-bold text-brand-accent flex items-center gap-1 font-mono">
                        <Star className="h-3 w-3 fill-brand-accent text-brand-accent" />
                        {r.rating.toFixed(1)}
                      </div>
                      {r.rating >= 4.8 && (
                        <div className="bg-brand-accent/95 px-2.5 py-1 rounded-full text-[9px] font-bold text-white flex items-center gap-1 uppercase tracking-wider">
                          <Sparkles className="h-2.5 w-2.5" /> Signature
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      aria-label="Save resort to favorites"
                      onClick={(e) => toggleLike(r.id, e)}
                      className="absolute top-3 right-3 bg-[#141414]/80 p-2 rounded-full border border-white/10 cursor-pointer"
                    >
                      <Heart
                        className={`h-4 w-4 transition-all ${
                          isLiked ? 'fill-brand-accent text-brand-accent scale-110' : 'text-white/80 hover:text-white'
                        }`}
                      />
                    </button>

                    <div className="absolute bottom-3 left-3 right-14 flex items-center gap-1 text-[10px] font-semibold uppercase text-brand-accent tracking-widest truncate">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">{r.location}</span>
                    </div>
                  </div>

                  <div className="p-5 space-y-3.5 flex-1 flex flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-heading text-lg text-white line-clamp-1">{r.name}</h3>
                      <div className="text-right shrink-0">
                        <span className="text-base font-bold text-brand-accent font-mono">
                          ${prices.min}
                        </span>
                        <span className="block text-[9px] text-[#8A8A8A] font-semibold uppercase">
                          / night
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-[#A0A0A0] leading-relaxed line-clamp-2 flex-1">
                      {r.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {uniqueTypes.slice(0, 3).map((rt) => (
                        <span
                          key={rt.id}
                          className="bg-white/[0.04] border border-white/8 rounded-full px-2.5 py-1 text-[10px] font-medium text-[#C2BEB8]"
                        >
                          {rt.name}
                        </span>
                      ))}
                      {uniqueTypes.length > 3 && (
                        <span className="bg-white/[0.04] border border-white/8 rounded-full px-2.5 py-1 text-[10px] font-medium text-[#8A8A8A]">
                          +{uniqueTypes.length - 3} more
                        </span>
                      )}
                    </div>

                    <div className="flex gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => router.push(`/resorts/${r.id}`)}
                        className="rounded-xl border border-white/12 hover:border-brand-accent/50 text-[#D6D3CE] hover:text-white font-bold text-[10px] uppercase tracking-wider px-3.5 py-3 transition-all cursor-pointer"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={() => router.push(buildBookUrl(r.id))}
                        className="flex-grow rounded-xl bg-brand-accent hover:bg-brand-accent-hover text-white font-bold text-[10px] uppercase tracking-wider py-3 transition-all text-center flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        Reserve <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Toggle suite preview"
                        onClick={() => setExpandedResortId(isExpanded ? null : r.id)}
                        className={`rounded-xl border px-3 py-3 transition-all flex items-center justify-center shrink-0 cursor-pointer ${
                          isExpanded
                            ? 'border-brand-accent bg-brand-accent/15 text-brand-accent'
                            : 'border-white/10 bg-white/[0.03] hover:bg-white/10 text-white'
                        }`}
                      >
                        <Layers className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="pt-3 border-t border-white/8 space-y-2 animate-fade-in">
                        <span className="block font-bold uppercase text-[9px] text-[#8A8A8A] tracking-widest">
                          Available Room Categories
                        </span>
                        {uniqueTypes.map((rt) => (
                          <div
                            key={rt.id}
                            className="p-3 bg-[#141414] rounded-xl border border-white/8 flex items-center justify-between text-xs"
                          >
                            <div>
                              <span className="font-semibold text-white block">{rt.name}</span>
                              <span className="text-[10px] text-[#8A8A8A]">
                                <Users className="h-3 w-3 inline mr-1" />
                                Max {rt.maxOccupency} guests
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="font-bold text-brand-accent font-mono">
                                ${Number(rt.basePrice).toFixed(0)}
                              </span>
                              <span className="text-[9px] text-[#8A8A8A] block uppercase">
                                / night
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/8 pt-8 text-xs font-bold text-[#A0A0A0] uppercase tracking-wider select-none">
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setPage((p) => Math.max(1, p - 1));
              }}
              disabled={page === 1}
              className="rounded-xl border border-white/10 bg-[#1A1A1A] px-4 py-2.5 hover:border-white/25 disabled:opacity-35 flex items-center gap-1 transition-all cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Previous</span>
            </button>
            <div className="flex items-center gap-1.5">
              {getPageWindow(page, totalPages).map((item, idx) =>
                item === 'ellipsis' ? (
                  <span key={`el-${idx}`} className="px-2 text-[#666]">
                    &hellip;
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setLoading(true);
                      setPage(item);
                    }}
                    className={`w-9 h-9 rounded-xl text-xs font-bold font-mono transition-all cursor-pointer ${
                      page === item
                        ? 'bg-brand-accent text-white'
                        : 'bg-white/[0.04] text-[#A0A0A0] hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {item}
                  </button>
                )
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setPage((p) => Math.min(totalPages, p + 1));
              }}
              disabled={page === totalPages}
              className="rounded-xl border border-white/10 bg-[#1A1A1A] px-4 py-2.5 hover:border-white/25 disabled:opacity-35 flex items-center gap-1 transition-all cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

function ResortsBrowseWrapper() {
  const searchParams = useSearchParams();
  const searchKey = searchParams.toString();
  const parsedMaxPrice = Number(searchParams.get('maxPrice'));
  const parsedGuests = Number(searchParams.get('guests'));

  return (
    <ResortsBrowseContent
      key={searchKey}
      searchKey={searchKey}
      query={searchParams.get('query') || ''}
      type={searchParams.get('type') || 'all'}
      maxPrice={!Number.isNaN(parsedMaxPrice) && parsedMaxPrice > 0 ? parsedMaxPrice : 0}
      guests={!Number.isNaN(parsedGuests) && parsedGuests > 0 ? parsedGuests : 0}
      checkIn={searchParams.get('checkIn') || ''}
      checkOut={searchParams.get('checkOut') || ''}
    />
  );
}

export default function ResortsBrowsePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-32 space-y-8 bg-[#141414] min-h-screen">
          <div className="space-y-4 text-center">
            <div className="h-6 w-48 bg-white/5 animate-pulse rounded-md mx-auto" />
            <div className="h-4 w-96 bg-white/5 animate-pulse rounded-md mx-auto max-w-full" />
          </div>
          <ResortGridSkeleton count={6} />
        </div>
      }
    >
      <ResortsBrowseWrapper />
    </Suspense>
  );
}
