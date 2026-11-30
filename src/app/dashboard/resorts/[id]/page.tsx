'use client';
import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import SafeImage from '@/components/SafeImage';
import {
  ArrowLeft,
  Building,
  MapPin,
  Star,
  Plus,
  Trash2,
  Image as ImageIcon,
  Compass,
  CheckCircle,
  ShieldAlert,
  Sparkles,
  Globe,
  BedDouble,
} from 'lucide-react';
import { ResortCardSkeleton } from '@/components/SkeletonLoaders';
import { dashboardCache } from '@/lib/dashboardCache';

const LOCATION_PRESETS = [
  { name: 'Maldives', location: 'North Malé Atoll, Maldives', lat: 3.2028, lng: 73.2207 },
  { name: 'Bali', location: 'Uluwatu, Bali, Indonesia', lat: -8.4095, lng: 115.1889 },
  { name: 'Swiss Alps', location: 'Zermatt, Swiss Alps, Switzerland', lat: 45.9766, lng: 7.7491 },
  { name: 'Santorini', location: 'Oia, Santorini, Greece', lat: 36.3932, lng: 25.4615 },
  { name: 'Aspen', location: 'Aspen Mountain, Colorado, USA', lat: 39.1911, lng: -106.8175 },
  { name: 'Kyoto', location: 'Arashiyama, Kyoto, Japan', lat: 35.0116, lng: 135.7681 },
];

export default function EditResortPage() {
  const router = useRouter();
  const params = useParams();
  const resortId = params?.id as string;

  const [loadingResort, setLoadingResort] = useState(true);
  const [resortNameTitle, setResortNameTitle] = useState('Property');
  const [roomsCount, setRoomsCount] = useState(0);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [latitude, setLatitude] = useState('0.0');
  const [longitude, setLongitude] = useState('0.0');
  const [rating, setRating] = useState('5.0');

  const [imageUrlInput, setImageUrlInput] = useState('');
  const [images, setImages] = useState<string[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4500);
  };

  useEffect(() => {
    if (!resortId) return;
    const fetchResort = async () => {
      setLoadingResort(true);
      try {
        const res = await fetch(`/api/resorts/${resortId}`);
        const data = await res.json();
        const r = data.resort || data;
        if (res.ok && r && r.id) {
          setResortNameTitle(r.name || 'Property');
          setRoomsCount(Array.isArray(r.rooms) ? r.rooms.length : 0);
          setName(r.name || '');
          setDescription(r.description || '');
          setLocation(r.location || '');
          setLatitude(String(r.latitude ?? 0));
          setLongitude(String(r.longitude ?? 0));
          setRating(String(r.rating ?? 5.0));
          setImages(Array.isArray(r.images) ? r.images : []);
        } else {
          showToast(data.error || 'Failed to fetch resort data.', 'error');
        }
      } catch (err) {
        console.error(err);
        showToast('Error loading resort property details.', 'error');
      } finally {
        setLoadingResort(false);
      }
    };
    fetchResort();
  }, [resortId]);

  const handleAddImage = () => {
    if (!imageUrlInput.trim()) return;
    if (!images.includes(imageUrlInput.trim())) {
      setImages([...images, imageUrlInput.trim()]);
    }
    setImageUrlInput('');
  };

  const handleRemoveImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index));
  };

  const applyLocationPreset = (preset: (typeof LOCATION_PRESETS)[0]) => {
    setLocation(preset.location);
    setLatitude(String(preset.lat));
    setLongitude(String(preset.lng));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !description.trim() || !location.trim()) {
      showToast('Please fill in all required fields.', 'error');
      return;
    }
    if (images.length === 0) {
      showToast('Please add at least one image URL for the resort gallery.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        location: location.trim(),
        latitude: parseFloat(latitude) || 0,
        longitude: parseFloat(longitude) || 0,
        rating: parseFloat(rating) || 5.0,
        images,
      };

      const res = await fetch(`/api/resorts/${resortId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok) {
        showToast('Resort updated successfully!', 'success');
        dashboardCache.invalidate('resorts');
        dashboardCache.invalidate('overview');
        setTimeout(() => {
          router.push('/dashboard?tab=resorts');
        }, 1000);
      } else {
        showToast(data.error || 'Failed to update resort.', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Error updating resort property.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingResort) {
    return (
      <div className="min-h-screen bg-[#141414] text-[#E5E5E5] p-6 sm:p-8 space-y-6 max-w-5xl mx-auto">
        <ResortCardSkeleton />
        <ResortCardSkeleton />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#141414] text-[#E5E5E5] p-4 sm:p-6 md:p-8">
      {toast && (
        <div
          className={`fixed top-6 right-6 z-50 px-5 py-3.5 rounded-xl border backdrop-blur-md shadow-2xl flex items-center gap-3 animate-fade-in ${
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

      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b border-white/8">
          <div className="space-y-1.5 min-w-0">
            <button
              type="button"
              onClick={() => router.push('/dashboard?tab=resorts')}
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8A8A8A] hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Properties
            </button>
            <h1 className="font-heading text-2xl sm:text-3xl font-normal text-white flex items-center gap-3">
              <Building className="h-6 w-6 text-brand-accent shrink-0" />
              <span className="truncate">Edit Resort: {resortNameTitle}</span>
            </h1>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => router.push('/dashboard?tab=resorts')}
              className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl border border-white/12 text-xs font-bold uppercase text-[#A0A0A0] hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="flex-1 sm:flex-initial px-6 py-2.5 rounded-xl bg-brand-accent hover:bg-brand-accent-hover text-white text-xs font-bold uppercase tracking-wider shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <Sparkles className="h-4 w-4" />
              <span>{submitting ? 'Saving...' : 'Update Resort'}</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-[#1A1A1A] p-5 sm:p-8 rounded-2xl border border-white/8 space-y-6">
            <div className="flex items-center gap-3 pb-4 border-b border-white/8">
              <Compass className="h-5 w-5 text-brand-accent" />
              <h2 className="font-heading text-xl text-white">Property Overview</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A]">
                  Resort Name <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full bg-[#141414] border border-white/10 text-white rounded-xl px-4 py-3 text-xs focus:outline-none focus:border-brand-accent"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A]">
                  Destination Location <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <MapPin className="h-4 w-4 absolute left-3.5 top-3.5 text-[#8A8A8A]" />
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    required
                    className="w-full bg-[#141414] border border-white/10 text-white rounded-xl pl-10 pr-4 py-3 text-xs focus:outline-none focus:border-brand-accent"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A]">
                  Star Rating (1.0 – 5.0)
                </label>
                <div className="relative">
                  <Star className="h-4 w-4 absolute left-3.5 top-3.5 text-brand-accent" />
                  <input
                    type="number"
                    step="0.1"
                    min="1.0"
                    max="5.0"
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    className="w-full bg-[#141414] border border-white/10 text-white rounded-xl pl-10 pr-4 py-3 text-xs focus:outline-none focus:border-brand-accent"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A]">
                  Associated Units
                </label>
                <div className="px-4 py-3 bg-[#141414] border border-white/8 rounded-xl text-xs font-semibold text-brand-accent flex items-center gap-2">
                  <BedDouble className="h-4 w-4" /> {roomsCount} Registered Rooms
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A]">
                Description <span className="text-rose-400">*</span>
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                className="w-full bg-[#141414] border border-white/10 text-white rounded-xl p-4 text-xs focus:outline-none focus:border-brand-accent leading-relaxed"
              />
            </div>
          </div>

          <div className="bg-[#1A1A1A] p-5 sm:p-8 rounded-2xl border border-white/8 space-y-6">
            <div className="flex items-center gap-3 pb-4 border-b border-white/8">
              <Globe className="h-5 w-5 text-brand-accent" />
              <h2 className="font-heading text-xl text-white">Geographic Coordinates</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A]">
                  Latitude Decimal
                </label>
                <input
                  type="text"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  className="w-full bg-[#141414] border border-white/10 text-white rounded-xl px-4 py-3 text-xs font-mono focus:outline-none focus:border-brand-accent"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A]">
                  Longitude Decimal
                </label>
                <input
                  type="text"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  className="w-full bg-[#141414] border border-white/10 text-white rounded-xl px-4 py-3 text-xs font-mono focus:outline-none focus:border-brand-accent"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {LOCATION_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => applyLocationPreset(preset)}
                  className="px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/8 text-[10px] font-bold text-white cursor-pointer"
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-[#1A1A1A] p-5 sm:p-8 rounded-2xl border border-white/8 space-y-6">
            <div className="flex items-center gap-3 pb-4 border-b border-white/8">
              <ImageIcon className="h-5 w-5 text-brand-accent" />
              <h2 className="font-heading text-xl text-white">Media Gallery ({images.length})</h2>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="url"
                placeholder="Paste image URL (https://...)"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                className="flex-1 bg-[#141414] border border-white/10 text-white rounded-xl px-4 py-3 text-xs focus:outline-none focus:border-brand-accent"
              />
              <button
                type="button"
                onClick={handleAddImage}
                className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase tracking-wider cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
              >
                <Plus className="h-4 w-4" /> Add Image URL
              </button>
            </div>

            {images.length === 0 ? (
              <div className="text-center py-10 border border-dashed border-white/10 rounded-xl text-[#8A8A8A] text-xs">
                No images added yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {images.map((imgUrl, idx) => (
                  <div
                    key={idx}
                    className="relative h-36 rounded-xl overflow-hidden border border-white/10 bg-[#141414] group"
                  >
                    <SafeImage src={imgUrl} alt={`Gallery ${idx + 1}`} fill className="object-cover" />
                    <div className="absolute inset-0 bg-black/60 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex items-end justify-between p-3">
                      <span className="text-[10px] font-mono text-white/80 truncate max-w-[150px]">
                        {imgUrl}
                      </span>
                      <button
                        type="button"
                        aria-label="Remove image"
                        onClick={() => handleRemoveImage(idx)}
                        className="p-2 rounded-lg bg-rose-500/85 hover:bg-rose-500 text-white cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
