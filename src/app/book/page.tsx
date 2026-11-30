'use client';
import React, { useState, useEffect, useMemo, Suspense } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Map,
  Layers,
  Search,
  MapPin,
  Star,
  ChevronLeft,
  ChevronRight,
  Compass,
  ArrowRight,
  SlidersHorizontal,
  X,
  Sparkles,
  ChevronDown,
  Palmtree,
  Mountain,
  Waves,
  Trees,
} from 'lucide-react';
import { ResortGridSkeleton } from '@/components/SkeletonLoaders';
import SafeImage from '@/components/SafeImage';

const ResortMap = dynamic(() => import('@/components/ResortMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[450px] bg-[#141414] flex items-center justify-center rounded-2xl border border-white/10">
      <div className="text-brand-accent text-xs font-semibold uppercase tracking-widest animate-pulse">
        Loading Interactive Map...
      </div>
    </div>
  ),
});

interface Resort {
  id: string;
  name: string;
  location: string;
  latitude: number;
  longitude: number;
  description: string;
  rating: number;
  images: string[];
  rooms: {
    id: string;
    roomNum: string;
    roomType: {
      id: string;
      name: string;
      basePrice: number;
      maxOccupency: number;
    };
  }[];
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

async function requestResortsPage(page: number, query: string, type: string) {
  const res = await fetch(
    `/api/resorts?page=${page}&limit=12&query=${encodeURIComponent(query)}&type=${encodeURIComponent(type)}`
  );
  const data = await res.json();
  return { ok: res.ok, data };
}

function BookPageContent({
  initialViewMap,
  initialQuery,
  initialType,
}: {
  initialViewMap: boolean;
  initialQuery: string;
  initialType: string;
}) {
  const [resorts, setResorts] = useState<Resort[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalResorts, setTotalResorts] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [submittedQuery, setSubmittedQuery] = useState(initialQuery);
  const [selectedType, setSelectedType] = useState(initialType);
  const [selectedResortId, setSelectedResortId] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 2000]);
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState<'rating' | 'price-low' | 'price-high' | 'name'>('rating');
  const [imgIndices, setImgIndices] = useState<Record<string, number>>({});
  const [mobileShowMap, setMobileShowMap] = useState(initialViewMap);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const { ok, data } = await requestResortsPage(page, submittedQuery, selectedType);
        if (!active) return;
        if (ok) {
          const list: Resort[] = data.resorts || [];
          setResorts(list);
          setTotalResorts(data.total || 0);
          setTotalPages(data.totalPages || 1);
        }
      } catch (e) {
        console.error('Error fetching resorts:', e);
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [page, selectedType, submittedQuery]);

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    if (page !== 1 || submittedQuery !== searchQuery) {
      setPage(1);
      setSubmittedQuery(searchQuery);
      return;
    }
    try {
      const { ok, data } = await requestResortsPage(1, searchQuery, selectedType);
      if (ok) {
        const list: Resort[] = data.resorts || [];
        setResorts(list);
        setTotalResorts(data.total || 0);
        setTotalPages(data.totalPages || 1);
      }
    } catch (err) {
      console.error('Error fetching resorts:', err);
    } finally {
      setLoading(false);
    }
  };

  const getResortPriceRange = (r: Resort) => {
    if (!r.rooms || r.rooms.length === 0) return { min: 0, max: 0 };
    const prices = r.rooms.map((room) => Number(room.roomType.basePrice));
    return { min: Math.min(...prices), max: Math.max(...prices) };
  };

  const filteredResorts = useMemo(() => {
    let list = [...resorts];
    list = list.filter((r) => {
      const p = getResortPriceRange(r);
      if (r.rooms.length === 0) return true;
      return p.min <= priceRange[1] && p.max >= priceRange[0];
    });
    if (minRating > 0) list = list.filter((r) => r.rating >= minRating);
    if (sortBy === 'rating') list.sort((a, b) => b.rating - a.rating);
    else if (sortBy === 'price-low') list.sort((a, b) => getResortPriceRange(a).min - getResortPriceRange(b).min);
    else if (sortBy === 'price-high') list.sort((a, b) => getResortPriceRange(b).max - getResortPriceRange(a).max);
    else if (sortBy === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [resorts, priceRange, minRating, sortBy]);

  const getImgIdx = (id: string) => imgIndices[id] || 0;
  const nextImg = (id: string, total: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setImgIndices((prev) => ({ ...prev, [id]: ((prev[id] || 0) + 1) % total }));
  };
  const prevImg = (id: string, total: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setImgIndices((prev) => ({ ...prev, [id]: ((prev[id] || 0) - 1 + total) % total }));
  };

  const categories = [
    { id: 'all', label: 'All Escapes', icon: Compass },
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

  const activeFiltersCount = (minRating > 0 ? 1 : 0) + (priceRange[0] > 0 || priceRange[1] < 2000 ? 1 : 0);

  return (
    <div className="min-h-screen bg-[#141414] text-[#E5E5E5] w-full relative overflow-x-clip pt-[62px] md:pt-[68px]">
      {/* STICKY HEADER / FILTER BAR */}
      <div className="sticky top-[62px] md:top-[68px] z-30 bg-[#141414]/95 backdrop-blur-xl border-b border-white/8">
        <div className="mx-auto max-w-[1920px] px-4 sm:px-6 lg:px-8 py-3.5 space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 shrink-0">
                <Compass className="h-6 w-6 text-brand-accent" />
                <div>
                  <h1 className="font-heading text-base sm:text-lg font-normal text-white leading-tight">
                    Interactive Stays Map
                  </h1>
                  <span className="text-[10px] text-[#8A8A8A] font-semibold uppercase tracking-wider block">
                    {totalResorts} verified properties
                  </span>
                </div>
              </div>

              {/* Mobile List/Map + Filter */}
              <div className="flex md:hidden items-center gap-1.5">
                <div className="inline-flex rounded-full bg-white/5 border border-white/10 p-0.5">
                  <button
                    type="button"
                    onClick={() => setMobileShowMap(false)}
                    className={`px-2.5 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors ${
                      !mobileShowMap ? 'bg-brand-accent text-white' : 'text-[#A0A0A0]'
                    }`}
                  >
                    <Layers className="h-3 w-3" />
                    <span>List</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileShowMap(true)}
                    className={`px-2.5 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors ${
                      mobileShowMap ? 'bg-brand-accent text-white' : 'text-[#A0A0A0]'
                    }`}
                  >
                    <Map className="h-3 w-3" />
                    <span>Map</span>
                  </button>
                </div>

                <button
                  type="button"
                  aria-label="Toggle filters"
                  onClick={() => setShowFilters(!showFilters)}
                  className={`relative flex sm:hidden items-center gap-1.5 px-2.5 py-2 rounded-full border text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    showFilters || activeFiltersCount > 0
                      ? 'border-brand-accent/50 bg-brand-accent/15 text-brand-accent'
                      : 'border-white/10 bg-white/5 text-[#A0A0A0]'
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  {activeFiltersCount > 0 && (
                    <span className="bg-brand-accent text-white text-[8px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                      {activeFiltersCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

            <form
              onSubmit={handleSearchSubmit}
              className="w-full sm:max-w-md lg:max-w-lg bg-[#1A1A1A] border border-white/10 rounded-full p-1 flex items-center focus-within:border-brand-accent/50 transition-colors"
            >
              <div className="flex items-center gap-2 pl-3 flex-grow">
                <Search className="h-4 w-4 text-[#73706B] shrink-0" />
                <input
                  type="text"
                  placeholder="Search destination or resort..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-transparent text-xs text-white outline-none w-full placeholder-[#666] font-medium"
                />
              </div>
              <button
                type="submit"
                className="bg-brand-accent hover:bg-brand-accent-hover text-white font-bold text-[10px] uppercase tracking-wider px-4 py-2 rounded-full transition-all shrink-0 cursor-pointer"
              >
                Search
              </button>
            </form>

            <div className="hidden sm:flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowFilters(!showFilters)}
                className={`relative flex items-center gap-2 px-4 py-2 rounded-full border text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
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
                  className="appearance-none bg-white/5 border border-white/10 text-[10px] font-bold uppercase tracking-wider text-[#E5E5E5] px-4 py-2 pr-8 rounded-full outline-none cursor-pointer hover:border-white/20 transition-all"
                >
                  <option value="rating">Top Rated</option>
                  <option value="price-low">Price: Low → High</option>
                  <option value="price-high">Price: High → Low</option>
                  <option value="name">A → Z</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-3 w-3 text-[#8A8A8A] pointer-events-none" />
              </div>
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            {categories.map((cat) => {
              const Icon = cat.icon;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setLoading(true);
                    setSelectedType(cat.id);
                    setPage(1);
                  }}
                  className={`px-3.5 py-1.5 rounded-full border text-[10px] font-bold uppercase tracking-wider shrink-0 transition-all flex items-center gap-1.5 cursor-pointer ${
                    selectedType === cat.id
                      ? 'border-brand-accent/50 bg-brand-accent/15 text-brand-accent'
                      : 'border-white/8 bg-transparent text-[#A0A0A0] hover:border-white/20 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {showFilters && (
          <div className="border-t border-white/8 bg-[#1A1A1A]/95 backdrop-blur-md animate-fade-in">
            <div className="mx-auto max-w-[1920px] px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-end gap-8">
              <div className="space-y-2 min-w-[220px]">
                <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-[#8A8A8A]">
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
                  onChange={(e) => setPriceRange([0, Number(e.target.value)])}
                  className="w-full"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-[#8A8A8A]">
                  Minimum Rating
                </label>
                <div className="flex gap-1.5">
                  {ratingOptions.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setMinRating(opt.value)}
                      className={`px-3 py-1.5 rounded-lg border text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                        minRating === opt.value
                          ? 'border-brand-accent/50 bg-brand-accent/15 text-brand-accent'
                          : 'border-white/8 text-[#A0A0A0] hover:text-white'
                      }`}
                    >
                      {opt.value > 0 && <Star className="h-2.5 w-2.5 fill-current" />}
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {activeFiltersCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setPriceRange([0, 2000]);
                    setMinRating(0);
                  }}
                  className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-rose-400 hover:text-rose-300 cursor-pointer pb-1"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear Filters
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* SPLIT LAYOUT: LIST + MAP */}
      <div className="flex flex-col md:flex-row relative">
        <div
          className={`w-full md:w-[55%] lg:w-[60%] px-4 sm:px-6 lg:px-8 py-8 space-y-6 pb-28 md:pb-12 ${
            mobileShowMap ? 'hidden md:block' : 'block'
          }`}
        >
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-[#8A8A8A] select-none">
            <span>
              {filteredResorts.length} of {totalResorts} destinations shown
            </span>
            <span className="font-mono">
              Page {page} / {totalPages}
            </span>
          </div>

          {loading ? (
            <ResortGridSkeleton count={4} />
          ) : filteredResorts.length === 0 ? (
            <div className="text-center py-20 bg-[#1A1A1A] border border-white/8 rounded-2xl space-y-4">
              <Compass className="h-10 w-10 text-brand-accent mx-auto opacity-60" />
              <h3 className="text-base font-heading text-white">No Properties Found</h3>
              <p className="text-[#8A8A8A] text-xs max-w-xs mx-auto">
                Try adjusting your filters or browse a different sanctuary category.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {filteredResorts.map((r) => {
                const isSelected = r.id === selectedResortId;
                const images =
                  r.images && r.images.length > 0
                    ? r.images
                    : ['https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&q=80&w=600'];
                const imgIdx = getImgIdx(r.id);
                const prices = getResortPriceRange(r);

                return (
                  <div
                    key={r.id}
                    onMouseEnter={() => setSelectedResortId(r.id)}
                    onClick={() => setSelectedResortId(r.id)}
                    className={`group rounded-2xl border overflow-hidden transition-all duration-300 bg-[#1A1A1A] ${
                      isSelected
                        ? 'border-brand-accent/60 shadow-2xl shadow-brand-accent/10'
                        : 'border-white/8 hover:border-white/20'
                    }`}
                  >
                    <div className="relative h-48 sm:h-52 overflow-hidden">
                      <SafeImage
                        src={images[imgIdx]}
                        alt={r.name}
                        fill
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#141414]/85 via-transparent to-transparent" />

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
                          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1">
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

                      <div className="absolute top-3 left-3 bg-[#141414]/90 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10 text-[10px] font-bold text-brand-accent flex items-center gap-1 font-mono">
                        <Star className="h-3 w-3 fill-brand-accent text-brand-accent" />
                        <span>{r.rating.toFixed(1)}</span>
                      </div>
                      {r.rating >= 4.8 && (
                        <div className="absolute top-3 right-3 bg-brand-accent/95 px-2.5 py-1 rounded-full text-[9px] font-bold text-white flex items-center gap-1 uppercase tracking-wider">
                          <Sparkles className="h-2.5 w-2.5" />
                          Favourite
                        </div>
                      )}
                    </div>

                    <div className="p-5 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-heading text-lg text-white line-clamp-1">{r.name}</h3>
                          <div className="flex items-center gap-1 text-[11px] text-[#8A8A8A] mt-0.5">
                            <MapPin className="h-3 w-3 text-brand-accent shrink-0" />
                            <span className="truncate">{r.location}</span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-base font-bold text-brand-accent font-mono">
                            ${prices.min}
                          </span>
                          <span className="block text-[9px] text-[#8A8A8A] font-semibold uppercase">
                            / night
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-[#A0A0A0] leading-relaxed line-clamp-2">
                        {r.description}
                      </p>

                      <div className="flex flex-wrap gap-1.5">
                        {(() => {
                          const seen = new Set();
                          return r.rooms
                            .filter((room) => {
                              if (seen.has(room.roomType.id)) return false;
                              seen.add(room.roomType.id);
                              return true;
                            })
                            .slice(0, 3)
                            .map((room) => (
                              <span
                                key={room.roomType.id}
                                className="bg-white/[0.04] border border-white/8 rounded-full px-2.5 py-1 text-[10px] font-medium text-[#C2BEB8]"
                              >
                                {room.roomType.name}
                              </span>
                            ));
                        })()}
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          title="Focus sanctuary on map"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedResortId(r.id);
                            setMobileShowMap(true);
                          }}
                          className={`rounded-xl border px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1 transition-all cursor-pointer ${
                            isSelected
                              ? 'border-brand-accent/60 bg-brand-accent/15 text-brand-accent'
                              : 'border-white/12 text-[#A0A0A0] hover:border-brand-accent/50 hover:text-white'
                          }`}
                        >
                          <MapPin className="h-3.5 w-3.5" />
                        </button>
                        <Link
                          href={`/resorts/${r.id}`}
                          className="flex-1 rounded-xl border border-white/12 hover:border-brand-accent/50 px-3 py-2.5 text-[#D6D3CE] hover:text-white text-[10px] font-bold uppercase tracking-wider text-center transition-all"
                        >
                          Overview
                        </Link>
                        <Link
                          href={`/book/${r.id}`}
                          className="flex-1 rounded-xl bg-brand-accent hover:bg-brand-accent-hover px-3 py-2.5 text-white text-[10px] font-bold uppercase tracking-wider text-center flex items-center justify-center gap-1.5 transition-all"
                        >
                          <span>Book Stay</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/8 pt-8 text-xs font-semibold text-[#A0A0A0] uppercase tracking-wider select-none">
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
                <span>Prev</span>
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
        </div>

        {/* STICKY MAP PANEL */}
        <div
          className={`w-full md:w-[45%] lg:w-[40%] md:sticky md:top-[168px] md:h-[calc(100vh-180px)] p-3 sm:p-5 pb-28 md:pb-6 ${
            mobileShowMap ? 'block h-[calc(100dvh-230px)] min-h-[460px]' : 'hidden md:block'
          }`}
        >
          <div className="w-full h-full min-h-[440px]">
            <ResortMap
              resorts={filteredResorts}
              selectedResortId={selectedResortId}
              onMarkerClick={(id) => setSelectedResortId(id)}
              visible={mobileShowMap}
              minHeight={440}
            />
          </div>
        </div>
      </div>

      {/* MOBILE MAP/LIST TOGGLE FAB */}
      <button
        type="button"
        onClick={() => setMobileShowMap(!mobileShowMap)}
        className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 md:hidden rounded-full bg-brand-accent hover:bg-brand-accent-hover px-5 py-3 font-bold uppercase tracking-wider text-[11px] text-white flex items-center gap-2 shadow-xl active:scale-95 transition-all cursor-pointer border border-white/15"
      >
        {mobileShowMap ? (
          <>
            <Layers className="h-4 w-4" />
            <span>Show List ({filteredResorts.length})</span>
          </>
        ) : (
          <>
            <Map className="h-4 w-4" />
            <span>Show Map ({filteredResorts.length})</span>
          </>
        )}
      </button>
    </div>
  );
}

function BookPageSearchWrapper() {
  const searchParams = useSearchParams();
  const viewParam = searchParams.get('view');
  const queryParam = searchParams.get('query') || '';
  const typeParam = searchParams.get('type') || 'all';
  return (
    <BookPageContent
      key={`${viewParam}-${queryParam}-${typeParam}`}
      initialViewMap={viewParam === 'map'}
      initialQuery={queryParam}
      initialType={typeParam}
    />
  );
}

export default function BookPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#141414] flex items-center justify-center">
          <div className="text-brand-accent text-xs font-bold uppercase tracking-widest animate-pulse">
            Loading Interactive Stays Atlas...
          </div>
        </div>
      }
    >
      <BookPageSearchWrapper />
    </Suspense>
  );
}
