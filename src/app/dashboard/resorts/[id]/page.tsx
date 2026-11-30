'use client';
import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { AdminResortForm, ResortFormPayload } from '@/components/admin/AdminResortForm';
import { ResortCardSkeleton } from '@/components/SkeletonLoaders';
import { dashboardCache } from '@/lib/dashboardCache';

export default function EditResortPage() {
  const router = useRouter();
  const params = useParams();
  const resortId = params?.id as string;

  const [loadingResort, setLoadingResort] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [initialTitle, setInitialTitle] = useState('Property');
  const [roomsCount, setRoomsCount] = useState(0);
  const [initialValues, setInitialValues] = useState<{
    name: string;
    description: string;
    location: string;
    latitude: string;
    longitude: string;
    rating: string;
    images: string[];
  } | null>(null);

  useEffect(() => {
    if (!resortId) return;
    let active = true;
    const fetchResort = async () => {
      setLoadingResort(true);
      try {
        const res = await fetch(`/api/resorts/${resortId}`);
        const data = await res.json();
        const r = data.resort || data;
        if (!active) return;
        if (res.ok && r && r.id) {
          setInitialTitle(r.name || 'Property');
          setRoomsCount(Array.isArray(r.rooms) ? r.rooms.length : 0);
          setInitialValues({
            name: r.name || '',
            description: r.description || '',
            location: r.location || '',
            latitude: String(r.latitude ?? 0),
            longitude: String(r.longitude ?? 0),
            rating: String(r.rating ?? 5.0),
            images: Array.isArray(r.images) ? r.images : [],
          });
        } else {
          setLoadError(data.error || 'Failed to load resort property.');
        }
      } catch {
        if (active) setLoadError('Network error while loading property details.');
      } finally {
        if (active) setLoadingResort(false);
      }
    };
    void fetchResort();
    return () => {
      active = false;
    };
  }, [resortId]);

  const handleSave = async (payload: ResortFormPayload) => {
    const res = await fetch(`/api/resorts/${resortId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      dashboardCache.invalidate('resorts');
      dashboardCache.invalidate('overview');
      return { ok: true };
    }
    return { ok: false, error: data.error || 'Failed to update resort.' };
  };

  if (loadingResort) {
    return (
      <div className="min-h-screen bg-[#141414] text-[#E5E5E5] p-6 sm:p-8 space-y-6 max-w-5xl mx-auto">
        <ResortCardSkeleton />
        <ResortCardSkeleton />
      </div>
    );
  }

  if (loadError || !initialValues) {
    return (
      <div className="min-h-screen bg-[#141414] text-[#E5E5E5] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#181818] border border-white/10 rounded-2xl p-6 text-center space-y-4">
          <ShieldAlert className="h-8 w-8 text-rose-400 mx-auto" />
          <h2 className="font-heading text-xl text-white">Unable to Load Property</h2>
          <p className="text-xs text-[#8A8A8A]">{loadError || 'Property record not found.'}</p>
          <button
            type="button"
            onClick={() => router.push('/dashboard?tab=resorts')}
            className="h-9 px-4 rounded-xl bg-white/[0.06] hover:bg-white/12 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Properties
          </button>
        </div>
      </div>
    );
  }

  return (
    <AdminResortForm
      mode="edit"
      resortId={resortId}
      initialTitle={initialTitle}
      roomsCount={roomsCount}
      initialValues={initialValues}
      onSave={handleSave}
    />
  );
}
