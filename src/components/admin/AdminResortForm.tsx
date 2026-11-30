'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import SafeImage from '@/components/SafeImage';
import {
  ArrowLeft,
  BedDouble,
  Building,
  CheckCircle,
  Compass,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  MapPin,
  Plus,
  Save,
  ShieldAlert,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import {
  ADMIN_BTN_PRIMARY,
  ADMIN_BTN_SECONDARY,
  ADMIN_INPUT_CLASS,
  AdminFormField,
  AdminPanel,
} from './AdminPrimitives';

export const RESORT_LOCATION_PRESETS = [
  { name: 'Maldives', location: 'North Malé Atoll, Maldives', lat: 3.2028, lng: 73.2207 },
  { name: 'Bali', location: 'Uluwatu, Bali, Indonesia', lat: -8.4095, lng: 115.1889 },
  { name: 'Swiss Alps', location: 'Zermatt, Swiss Alps, Switzerland', lat: 45.9766, lng: 7.7491 },
  { name: 'Santorini', location: 'Oia, Santorini, Greece', lat: 36.3932, lng: 25.4615 },
  { name: 'Aspen', location: 'Aspen Mountain, Colorado, USA', lat: 39.1911, lng: -106.8175 },
  { name: 'Kyoto', location: 'Arashiyama, Kyoto, Japan', lat: 35.0116, lng: 135.7681 },
];

export const RESORT_IMAGE_PRESETS = [
  'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80',
];

export interface ResortFormPayload {
  name: string;
  description: string;
  location: string;
  latitude: number;
  longitude: number;
  rating: number;
  images: string[];
}

export function AdminResortForm({
  mode,
  resortId,
  initialTitle,
  roomsCount,
  initialValues,
  onSave,
}: {
  mode: 'create' | 'edit';
  resortId?: string;
  initialTitle?: string;
  roomsCount?: number;
  initialValues?: {
    name: string;
    description: string;
    location: string;
    latitude: string;
    longitude: string;
    rating: string;
    images: string[];
  };
  onSave: (payload: ResortFormPayload) => Promise<{ ok: boolean; error?: string }>;
}) {
  const router = useRouter();

  const [name, setName] = useState(initialValues?.name ?? '');
  const [description, setDescription] = useState(initialValues?.description ?? '');
  const [location, setLocation] = useState(initialValues?.location ?? '');
  const [latitude, setLatitude] = useState(initialValues?.latitude ?? '3.2028');
  const [longitude, setLongitude] = useState(initialValues?.longitude ?? '73.2207');
  const [rating, setRating] = useState(initialValues?.rating ?? '5.0');

  const [imageUrlInput, setImageUrlInput] = useState('');
  const [images, setImages] = useState<string[]>(
    initialValues?.images ?? [RESORT_IMAGE_PRESETS[0]]
  );

  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4500);
  };

  const handleAddImage = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (!images.includes(trimmed)) {
      setImages((prev) => [...prev, trimmed]);
    }
    setImageUrlInput('');
  };

  const handleRemoveImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const applyLocationPreset = (preset: (typeof RESORT_LOCATION_PRESETS)[0]) => {
    setLocation(preset.location);
    setLatitude(String(preset.lat));
    setLongitude(String(preset.lng));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !description.trim() || !location.trim()) {
      showToast('Please fill in all required property fields.', 'error');
      return;
    }
    if (images.length === 0) {
      showToast('Please add at least one architectural photo URL.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const result = await onSave({
        name: name.trim(),
        description: description.trim(),
        location: location.trim(),
        latitude: parseFloat(latitude) || 0,
        longitude: parseFloat(longitude) || 0,
        rating: parseFloat(rating) || 5.0,
        images,
      });

      if (result.ok) {
        showToast(
          mode === 'create'
            ? 'Resort property registered successfully!'
            : 'Resort property updated successfully!',
          'success'
        );
        setTimeout(() => {
          router.push('/dashboard?tab=resorts');
        }, 900);
      } else {
        showToast(result.error || 'Failed saving resort property.', 'error');
      }
    } catch {
      showToast('Unexpected error while saving property.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const numericRating = Math.min(5, Math.max(1, parseFloat(rating) || 5.0));
  const readinessChecks = [
    { label: 'Property Title', ready: name.trim().length >= 3 },
    { label: 'Destination Address', ready: location.trim().length >= 3 },
    { label: 'Editorial Narrative', ready: description.trim().length >= 10 },
    { label: 'Cover Media Asset', ready: images.length > 0 },
  ];

  return (
    <div className="min-h-screen bg-[#141414] text-[#E5E5E5] flex flex-col">
      {toast && (
        <div
          className={`fixed top-5 right-5 z-[60] px-5 py-3.5 rounded-xl border backdrop-blur-md shadow-2xl flex items-center gap-3 animate-fade-in max-w-sm ${
            toast.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
              : 'bg-rose-500/15 border-rose-500/35 text-rose-300'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle className="h-4 w-4 shrink-0" />
          ) : (
            <ShieldAlert className="h-4 w-4 shrink-0" />
          )}
          <span className="text-xs font-semibold">{toast.msg}</span>
        </div>
      )}

      {/* Top Sticky Admin Action Bar */}
      <header className="sticky top-0 z-30 h-16 border-b border-white/[0.08] bg-[#111111]/95 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => router.push('/dashboard?tab=resorts')}
            className="h-9 px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-semibold text-[#D6D3CE] hover:text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Properties</span>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#7A7A7A]">
              <span className="text-brand-accent">Admin Console</span>
              <span>/</span>
              <span>Portfolio</span>
              <span>/</span>
              <span className="text-[#A0A0A0]">
                {mode === 'create' ? 'New Listing' : 'Edit Property'}
              </span>
            </div>
            <h1 className="font-heading text-lg sm:text-xl text-white truncate leading-tight flex items-center gap-2">
              <Building className="h-4 w-4 text-brand-accent shrink-0" />
              <span className="truncate">
                {mode === 'create'
                  ? 'Register New Resort Property'
                  : `Edit: ${initialTitle || name || 'Property'}`}
              </span>
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {mode === 'edit' && resortId && (
            <Link
              href={`/resorts/${resortId}`}
              className="hidden md:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-semibold text-[#D6D3CE] hover:text-white transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5 text-brand-accent" />
              <span>View Public Page</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => router.push('/dashboard?tab=resorts')}
            className={`${ADMIN_BTN_SECONDARY} hidden sm:inline-flex`}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className={ADMIN_BTN_PRIMARY}
          >
            {mode === 'create' ? (
              <Sparkles className="h-3.5 w-3.5" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            <span>
              {submitting
                ? 'Saving...'
                : mode === 'create'
                  ? 'Publish Property'
                  : 'Save Changes'}
            </span>
          </button>
        </div>
      </header>

      {/* Main 2-Column Workspace */}
      <div className="flex-1 w-full max-w-[1360px] mx-auto p-4 sm:p-6 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-8 space-y-6">
          {/* Card 1: Core Overview */}
          <AdminPanel className="p-5 sm:p-7 space-y-5">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-brand-accent/12 border border-brand-accent/25 text-brand-accent flex items-center justify-center">
                  <Compass className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="font-heading text-lg text-white">Property Information</h2>
                  <p className="text-[11px] text-[#8A8A8A]">
                    Editorial naming, destination geography, and portfolio classification
                  </p>
                </div>
              </div>
              {typeof roomsCount === 'number' && (
                <span className="px-3 py-1 rounded-full bg-brand-accent/12 border border-brand-accent/25 text-[#E8AD86] text-[11px] font-mono font-bold inline-flex items-center gap-1.5 shrink-0">
                  <BedDouble className="h-3.5 w-3.5" />
                  {roomsCount} Suites
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <AdminFormField label="Resort Title" required>
                <input
                  type="text"
                  placeholder="e.g. Horizon Pearl Resort & Spa"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className={ADMIN_INPUT_CLASS}
                />
              </AdminFormField>

              <AdminFormField label="Destination Location" required>
                <div className="relative">
                  <MapPin className="h-3.5 w-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7A7A7A]" />
                  <input
                    type="text"
                    placeholder="e.g. Baa Atoll, Maldives"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    required
                    className={`${ADMIN_INPUT_CLASS} pl-9`}
                  />
                </div>
              </AdminFormField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <AdminFormField label="Luxury Rating (1.0 – 5.0)">
                <div className="relative">
                  <Star className="h-3.5 w-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-accent" />
                  <input
                    type="number"
                    step="0.1"
                    min="1.0"
                    max="5.0"
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    className={`${ADMIN_INPUT_CLASS} pl-9 font-mono`}
                  />
                </div>
              </AdminFormField>

              <div className="sm:col-span-2 space-y-1.5">
                <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-[#9A9A9A]">
                  Quick Destination Presets
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {RESORT_LOCATION_PRESETS.map((p) => {
                    const isSelected = location === p.location;
                    return (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => applyLocationPreset(p)}
                        className={`h-8 px-3 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-brand-accent text-white border-brand-accent'
                            : 'bg-[#121212] text-[#B0B0B0] border-white/[0.08] hover:text-white hover:border-white/20'
                        }`}
                      >
                        {p.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <AdminFormField label="Architectural Narrative & Amenities" required>
              <textarea
                rows={4}
                placeholder="Describe the suites, private infinity pools, wellness rituals, and culinary heritage..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                className="w-full bg-[#121212] border border-white/[0.09] text-white placeholder-[#6D6D6D] rounded-xl p-3.5 text-xs focus:outline-none focus:border-brand-accent focus:ring-1 focus:ring-brand-accent/30 leading-relaxed resize-y"
              />
            </AdminFormField>
          </AdminPanel>

          {/* Card 2: Geographic Coordinates */}
          <AdminPanel className="p-5 sm:p-7 space-y-5">
            <div className="flex items-center gap-2.5 pb-4 border-b border-white/[0.07]">
              <div className="w-8 h-8 rounded-xl bg-brand-accent/12 border border-brand-accent/25 text-brand-accent flex items-center justify-center">
                <Globe className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-heading text-lg text-white">Geographic Atlas Coordinates</h2>
                <p className="text-[11px] text-[#8A8A8A]">
                  Used to pin the destination accurately on the interactive discovery map
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <AdminFormField label="Latitude Decimal">
                <input
                  type="text"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  className={`${ADMIN_INPUT_CLASS} font-mono`}
                />
              </AdminFormField>
              <AdminFormField label="Longitude Decimal">
                <input
                  type="text"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  className={`${ADMIN_INPUT_CLASS} font-mono`}
                />
              </AdminFormField>
            </div>
          </AdminPanel>

          {/* Card 3: Visual Media Gallery */}
          <AdminPanel className="p-5 sm:p-7 space-y-5">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-brand-accent/12 border border-brand-accent/25 text-brand-accent flex items-center justify-center">
                  <ImageIcon className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="font-heading text-lg text-white">Media Gallery</h2>
                  <p className="text-[11px] text-[#8A8A8A]">
                    High-resolution architectural photographs displayed on showcase cards
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/[0.08] font-mono text-[10px] text-[#D6D3CE]">
                {images.length} Image{images.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="url"
                placeholder="Paste high-resolution image URL (https://...)"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                className={`${ADMIN_INPUT_CLASS} flex-1`}
              />
              <button
                type="button"
                onClick={handleAddImage}
                className="h-10 px-4 rounded-xl bg-white/[0.07] hover:bg-white/14 border border-white/10 text-white font-bold text-xs uppercase tracking-wider cursor-pointer inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors"
              >
                <Plus className="h-4 w-4 text-brand-accent" />
                <span>Add URL</span>
              </button>
            </div>

            {mode === 'create' && (
              <div className="flex flex-wrap gap-1.5">
                {RESORT_IMAGE_PRESETS.map((sampleUrl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      if (!images.includes(sampleUrl)) setImages((prev) => [...prev, sampleUrl]);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#121212] hover:bg-white/[0.06] text-[10px] font-medium text-[#A0A0A0] hover:text-white border border-white/[0.07] cursor-pointer transition-colors"
                  >
                    + Curated Photo #{idx + 1}
                  </button>
                ))}
              </div>
            )}

            {images.length === 0 ? (
              <div className="text-center py-10 border border-dashed border-white/[0.1] rounded-xl text-[#8A8A8A] text-xs">
                No media URLs added yet. Add at least one cover photograph above.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                {images.map((imgUrl, idx) => (
                  <div
                    key={`${imgUrl}-${idx}`}
                    className="relative h-36 rounded-xl overflow-hidden border border-white/[0.1] bg-[#121212] group"
                  >
                    <SafeImage src={imgUrl} alt={`Gallery ${idx + 1}`} fill className="object-cover" />
                    {idx === 0 && (
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-brand-accent text-white text-[9px] font-bold uppercase tracking-wider shadow">
                        Cover
                      </span>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex items-end justify-between p-2.5">
                      <span className="text-[10px] font-mono text-white/85 truncate max-w-[140px]">
                        {imgUrl}
                      </span>
                      <button
                        type="button"
                        aria-label="Remove image"
                        onClick={() => handleRemoveImage(idx)}
                        className="p-1.5 rounded-lg bg-rose-500/85 hover:bg-rose-500 text-white cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </AdminPanel>
        </form>

        {/* Sticky Live Card Preview Sidebar */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          <AdminPanel className="overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/[0.07] bg-[#131313] flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-accent">
                Live Card Preview
              </span>
              <span className="text-[10px] font-mono text-[#7E7E7E]">Portfolio Grid</span>
            </div>

            <div className="p-4">
              <div className="rounded-xl bg-[#121212] border border-white/[0.08] overflow-hidden">
                <div className="relative h-44 bg-[#0D0D0D]">
                  <SafeImage
                    src={images[0] || RESORT_IMAGE_PRESETS[0]}
                    alt={name || 'Resort Preview'}
                    fill
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/25" />
                  <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-md border border-white/10 text-[11px] font-bold text-white flex items-center gap-1">
                    <Star className="h-3 w-3 text-brand-accent fill-brand-accent" />
                    <span className="font-mono">{numericRating.toFixed(1)}</span>
                  </div>
                  <div className="absolute bottom-3 left-3 right-3">
                    <h3 className="font-heading text-base font-medium text-white truncate">
                      {name.trim() || 'Untitled Resort Sanctuary'}
                    </h3>
                  </div>
                </div>
                <div className="p-4 space-y-2">
                  <p className="text-[11px] text-[#9E9E9E] flex items-center gap-1.5 truncate">
                    <MapPin className="h-3.5 w-3.5 text-brand-accent shrink-0" />
                    <span className="truncate">{location.trim() || 'Location pending'}</span>
                  </p>
                  <p className="text-xs text-[#7E7E7E] line-clamp-2 min-h-[34px] leading-relaxed">
                    {description.trim() ||
                      'Architectural coastal & alpine sanctuary narrative preview...'}
                  </p>
                  <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-[10px] font-mono text-[#7E7E7E]">
                    <span>
                      {parseFloat(latitude || '0').toFixed(2)}°,{' '}
                      {parseFloat(longitude || '0').toFixed(2)}°
                    </span>
                    <span>{images.length} Media</span>
                  </div>
                </div>
              </div>
            </div>
          </AdminPanel>

          <AdminPanel className="p-5 space-y-3">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#8A8A8A] block">
              Publication Readiness
            </span>
            <div className="space-y-2">
              {readinessChecks.map((item) => (
                <div key={item.label} className="flex items-center justify-between text-xs">
                  <span className={item.ready ? 'text-[#E5E5E5]' : 'text-[#7A7A7A]'}>
                    {item.label}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                      item.ready
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                        : 'bg-white/[0.05] text-[#7A7A7A] border border-white/[0.06]'
                    }`}
                  >
                    {item.ready ? 'Ready' : 'Required'}
                  </span>
                </div>
              ))}
            </div>
          </AdminPanel>
        </aside>
      </div>
    </div>
  );
}
