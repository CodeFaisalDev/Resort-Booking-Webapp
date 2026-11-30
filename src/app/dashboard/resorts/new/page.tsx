'use client';
import React from 'react';
import { AdminResortForm, ResortFormPayload } from '@/components/admin/AdminResortForm';
import { dashboardCache } from '@/lib/dashboardCache';

export default function AddResortPage() {
  const handleSave = async (payload: ResortFormPayload) => {
    const res = await fetch('/api/resorts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      dashboardCache.invalidate('resorts');
      dashboardCache.invalidate('overview');
      return { ok: true };
    }
    return { ok: false, error: data.error || 'Failed to create resort.' };
  };

  return <AdminResortForm mode="create" onSave={handleSave} />;
}
