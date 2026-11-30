'use client';
import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Compass,
  Layers,
  MapPin,
  Star,
  ArrowUpRight,
  Maximize2,
  X,
} from 'lucide-react';
import SafeImage from '@/components/SafeImage';

export interface MapResortItem {
  id: string;
  name: string;
  location: string;
  latitude: number;
  longitude: number;
  rating: number;
  images?: string[];
  rooms?: {
    roomType: {
      basePrice: number | string;
    };
  }[];
}

interface ResortMapProps {
  resorts: MapResortItem[];
  selectedResortId: string | null;
  onMarkerClick?: (id: string) => void;
  visible?: boolean;
  focusQuery?: string;
  singleMode?: boolean;
  minHeight?: number;
}

type TileTheme = 'dark' | 'satellite' | 'light' | 'osm';

const TILE_CONFIG: Record<
  TileTheme,
  { url: string; attribution: string; label: string; subdomains?: string; maxZoom?: number }
> = {
  dark: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri, HERE, Garmin, OpenStreetMap contributors',
    label: 'Obsidian',
    maxZoom: 16,
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri, Maxar, Earthstar Geographics',
    label: 'Satellite',
    maxZoom: 18,
  },
  light: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri, HERE, Garmin, OpenStreetMap contributors',
    label: 'Atlas',
    maxZoom: 18,
  },
  osm: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    label: 'Street',
    maxZoom: 19,
  },
};

const REGION_FALLBACKS: Array<{ match: string; coords: [number, number] }> = [
  { match: 'maldives', coords: [3.2028, 73.2207] },
  { match: 'bali', coords: [-8.4095, 115.1889] },
  { match: 'santorini', coords: [36.3932, 25.4615] },
  { match: 'aspen', coords: [39.1911, -106.8175] },
  { match: 'swiss', coords: [46.5, 8.0] },
  { match: 'alps', coords: [46.5, 8.0] },
  { match: 'amalfi', coords: [40.6333, 14.6029] },
  { match: 'kyoto', coords: [35.0116, 135.7681] },
  { match: 'hawaii', coords: [20.7984, -156.3319] },
  { match: 'maui', coords: [20.7984, -156.3319] },
  { match: 'bahamas', coords: [25.0343, -77.3963] },
  { match: 'fiji', coords: [-17.7134, 178.065] },
  { match: 'dubai', coords: [25.2048, 55.2708] },
];

export function resolveResortCoords(resort: {
  latitude?: number | null;
  longitude?: number | null;
  name?: string;
  location?: string;
}): [number, number] | null {
  const lat = Number(resort.latitude);
  const lng = Number(resort.longitude);
  if (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    (Math.abs(lat) > 0.001 || Math.abs(lng) > 0.001)
  ) {
    return [lat, lng];
  }
  const text = `${resort.name || ''} ${resort.location || ''}`.toLowerCase();
  const hit = REGION_FALLBACKS.find((entry) => text.includes(entry.match));
  return hit ? hit.coords : null;
}

function getStartingPrice(resort: MapResortItem): number {
  if (resort.rooms && resort.rooms.length > 0) {
    const prices = resort.rooms
      .map((r) => Number(r.roomType?.basePrice))
      .filter((p) => Number.isFinite(p) && p > 0);
    if (prices.length > 0) return Math.min(...prices);
  }
  return Math.round((resort.rating || 4.8) * 120);
}

const createPinIcon = (active: boolean) =>
  L.divIcon({
    className: active ? 'custom-map-pin-active' : 'custom-map-pin',
    html: active
      ? `<div class="map-beacon-pulse" style="background-color:#B9784F;border:2.5px solid #FFFFFF;width:20px;height:20px;border-radius:50%;display:flex;align-items:center;justify-content:center;"><div style="width:5px;height:5px;border-radius:50%;background:#FFFFFF;"></div></div>`
      : `<div style="background-color:#B9784F;border:2px solid #141414;width:14px;height:14px;border-radius:50%;box-shadow:0 0 12px rgba(185,120,79,0.75);display:flex;align-items:center;justify-content:center;"><div style="width:4px;height:4px;border-radius:50%;background:#FFF4EC;"></div></div>`,
    iconSize: active ? [24, 24] : [16, 16],
    iconAnchor: active ? [12, 12] : [8, 8],
  });

export default function ResortMap({
  resorts,
  selectedResortId,
  onMarkerClick,
  visible = true,
  focusQuery = '',
  singleMode = false,
  minHeight = 420,
}: ResortMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersRef = useRef<Record<string, L.Marker>>({});
  const onMarkerClickRef = useRef(onMarkerClick);
  const hasFittedInitialBoundsRef = useRef(false);

  const [tileTheme, setTileTheme] = useState<TileTheme>('dark');
  const [showLayerMenu, setShowLayerMenu] = useState(false);
  const [previewDismissedForId, setPreviewDismissedForId] = useState<string | null>(null);

  useEffect(() => {
    onMarkerClickRef.current = onMarkerClick;
  }, [onMarkerClick]);

  const plottedPoints = useMemo(() => {
    return resorts
      .map((r) => {
        const coords = resolveResortCoords(r);
        return coords ? { resort: r, coords } : null;
      })
      .filter((entry): entry is { resort: MapResortItem; coords: [number, number] } => entry !== null);
  }, [resorts]);

  const selectedResort = useMemo(() => {
    if (!selectedResortId || previewDismissedForId === selectedResortId) return null;
    return resorts.find((r) => r.id === selectedResortId) || null;
  }, [resorts, selectedResortId, previewDismissedForId]);

  const fitAllResorts = useCallback(() => {
    const map = mapRef.current;
    const container = mapContainerRef.current;
    if (!map || !container || container.clientWidth === 0 || container.clientHeight === 0) return;

    if (plottedPoints.length === 0) {
      map.setView([20, 8], 2);
      return;
    }

    if (plottedPoints.length === 1) {
      map.flyTo(plottedPoints[0].coords, singleMode ? 7 : 6, { duration: 1.0 });
      return;
    }

    const bounds = L.latLngBounds(plottedPoints.map((p) => p.coords));
    map.fitBounds(bounds, { padding: [46, 46], maxZoom: 4, animate: true });
  }, [plottedPoints, singleMode]);

  // Mount Leaflet instance + ResizeObserver (never stalls at 0x0)
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    if (!mapRef.current) {
      const map = L.map(container, {
        zoomControl: false,
        scrollWheelZoom: false,
        worldCopyJump: true,
      }).setView([20.0, 10.0], 2);

      L.control.zoom({ position: 'bottomright' }).addTo(map);
      mapRef.current = map;
    }

    const map = mapRef.current;
    const ro = new ResizeObserver(() => {
      if (!mapRef.current || !mapContainerRef.current) return;
      if (mapContainerRef.current.clientWidth > 0 && mapContainerRef.current.clientHeight > 0) {
        mapRef.current.invalidateSize({ animate: false });
        if (!hasFittedInitialBoundsRef.current && plottedPoints.length > 0) {
          hasFittedInitialBoundsRef.current = true;
          fitAllResorts();
        }
      }
    });

    ro.observe(container);

    const t1 = setTimeout(() => map.invalidateSize({ animate: false }), 60);
    const t2 = setTimeout(() => map.invalidateSize({ animate: false }), 250);

    return () => {
      ro.disconnect();
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [fitAllResorts, plottedPoints.length]);

  // Sync active Tile Layer + automatic OSM fallback
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
      tileLayerRef.current = null;
    }

    const cfg = TILE_CONFIG[tileTheme];
    let errorCount = 0;

    const layer = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom || 18,
      ...(cfg.subdomains ? { subdomains: cfg.subdomains } : {}),
    });

    layer.on('tileerror', () => {
      errorCount += 1;
      if (errorCount >= 4 && tileTheme !== 'osm') {
        setTileTheme('osm');
      }
    });

    layer.addTo(map);
    tileLayerRef.current = layer;
  }, [tileTheme]);

  // Rebuild markers only when resorts array changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    Object.values(markersRef.current).forEach((m) => m.remove());
    markersRef.current = {};

    plottedPoints.forEach(({ resort, coords }) => {
      const marker = L.marker(coords, {
        icon: createPinIcon(resort.id === selectedResortId),
        zIndexOffset: resort.id === selectedResortId ? 500 : 0,
      }).addTo(map);

      marker.on('click', () => {
        setPreviewDismissedForId(null);
        onMarkerClickRef.current?.(resort.id);
      });

      marker.bindTooltip(
        `<div style="font-weight:700;color:#F2F2F2;">${resort.name}</div><div style="color:#B9784F;font-size:10px;margin-top:2px;">&#9733; ${Number(resort.rating || 4.8).toFixed(1)} &bull; $${getStartingPrice(resort)}/nt</div>`,
        {
          direction: 'top',
          offset: [0, -8],
          className: 'custom-map-tooltip',
        }
      );

      markersRef.current[resort.id] = marker;
    });

    const container = mapContainerRef.current;
    if (
      plottedPoints.length > 0 &&
      container &&
      container.clientWidth > 0 &&
      container.clientHeight > 0 &&
      !selectedResortId
    ) {
      hasFittedInitialBoundsRef.current = true;
      fitAllResorts();
    }
  }, [plottedPoints, fitAllResorts, selectedResortId]);

  // Update active beacon styling + camera flyTo without recreating markers
  useEffect(() => {
    const map = mapRef.current;
    const container = mapContainerRef.current;
    if (!map || !container) return;

    Object.entries(markersRef.current).forEach(([id, marker]) => {
      const active = id === selectedResortId;
      marker.setIcon(createPinIcon(active));
      marker.setZIndexOffset(active ? 500 : 0);
    });

    if (selectedResortId && container.clientWidth > 0 && container.clientHeight > 0) {
      const match = plottedPoints.find((p) => p.resort.id === selectedResortId);
      if (match) {
        map.flyTo(match.coords, singleMode ? 7 : 6, {
          duration: 1.0,
          easeLinearity: 0.25,
        });
      }
    }
  }, [selectedResortId, plottedPoints, singleMode]);

  // Focus map when destination search query changes (e.g., Home Stay Finder)
  useEffect(() => {
    const map = mapRef.current;
    const container = mapContainerRef.current;
    if (!map || !container || container.clientWidth === 0) return;

    const q = focusQuery.trim().toLowerCase();
    if (!q) return;

    const matchedResort = plottedPoints.find(
      ({ resort }) =>
        resort.name.toLowerCase().includes(q) || resort.location.toLowerCase().includes(q)
    );
    if (matchedResort) {
      map.flyTo(matchedResort.coords, 6, { duration: 1.1 });
      return;
    }

    const hit = REGION_FALLBACKS.find((entry) => q.includes(entry.match));
    if (hit) {
      map.flyTo(hit.coords, 6, { duration: 1.1 });
    }
  }, [focusQuery, plottedPoints]);

  // Ensure resize recalculation when parent toggles visibility (mobile Show Map)
  useEffect(() => {
    if (!visible || !mapRef.current) return;
    const map = mapRef.current;
    const t = setTimeout(() => {
      map.invalidateSize({ animate: false });
      if (!selectedResortId && plottedPoints.length > 0) {
        fitAllResorts();
      }
    }, 80);
    return () => clearTimeout(t);
  }, [visible, selectedResortId, plottedPoints.length, fitAllResorts]);

  // Cleanup map instance on unmount only
  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  return (
    <div
      className="relative isolate w-full h-full rounded-2xl overflow-hidden border border-white/12 bg-[#0D0D0D] shadow-2xl"
      style={{ minHeight: `${minHeight}px` }}
    >
      {/* Leaflet Target */}
      <div
        ref={mapContainerRef}
        className="w-full h-full z-0"
        style={{ minHeight: `${minHeight}px` }}
      />

      {/* Top-Left HUD: Property Count & Fit All */}
      <div className="absolute top-3.5 left-3.5 z-[450] flex items-center gap-2 pointer-events-none">
        <div className="pointer-events-auto inline-flex items-center gap-2 bg-[#141414]/88 backdrop-blur-xl border border-white/12 px-3 py-1.5 rounded-full text-[10px] font-semibold uppercase tracking-wider text-white shadow-lg">
          <span className="h-2 w-2 rounded-full bg-brand-accent animate-pulse" />
          <span className="font-mono">{plottedPoints.length}</span>
          <span className="text-[#A0A0A0] hidden sm:inline">Sanctuaries Plotted</span>
        </div>

        {!singleMode && plottedPoints.length > 1 && (
          <button
            type="button"
            onClick={() => {
              setPreviewDismissedForId(null);
              fitAllResorts();
            }}
            className="pointer-events-auto inline-flex items-center gap-1.5 bg-[#141414]/88 hover:bg-brand-accent backdrop-blur-xl border border-white/12 hover:border-brand-accent px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-[#E5E5E5] hover:text-white transition-all shadow-lg cursor-pointer"
          >
            <Maximize2 className="h-3 w-3" />
            <span>Global View</span>
          </button>
        )}
      </div>

      {/* Top-Right HUD: Map Style Switcher */}
      <div className="absolute top-3.5 right-3.5 z-[450]">
        <button
          type="button"
          onClick={() => setShowLayerMenu((v) => !v)}
          className="inline-flex items-center gap-1.5 bg-[#141414]/88 hover:bg-[#1E1E1E] backdrop-blur-xl border border-white/12 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-[#E5E5E5] shadow-lg cursor-pointer transition-colors"
        >
          <Layers className="h-3 w-3 text-brand-accent" />
          <span>{TILE_CONFIG[tileTheme].label}</span>
        </button>

        {showLayerMenu && (
          <div className="mt-1.5 bg-[#141414]/95 backdrop-blur-xl border border-white/15 rounded-xl p-1.5 shadow-2xl flex flex-col gap-1 min-w-[125px]">
            {(['dark', 'satellite', 'light', 'osm'] as TileTheme[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setTileTheme(mode);
                  setShowLayerMenu(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider text-left transition-colors cursor-pointer flex items-center justify-between ${
                  tileTheme === mode
                    ? 'bg-brand-accent text-white'
                    : 'text-[#A0A0A0] hover:bg-white/5 hover:text-white'
                }`}
              >
                <span>{TILE_CONFIG[mode].label}</span>
                {tileTheme === mode && <Compass className="h-3 w-3" />}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Bottom-Left HUD: Floating Selected Sanctuary Card */}
      {selectedResort && !singleMode && (
        <div className="absolute bottom-4 left-3.5 right-14 sm:right-auto sm:max-w-[330px] z-[450] bg-[#141414]/94 backdrop-blur-xl border border-white/15 rounded-2xl p-3 shadow-2xl animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-white/10 shrink-0">
              <SafeImage
                src={selectedResort.images?.[0]}
                alt={selectedResort.name}
                fill
                className="object-cover"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-heading text-sm text-white truncate leading-snug">
                  {selectedResort.name}
                </h4>
                <button
                  type="button"
                  aria-label="Close map preview card"
                  onClick={() => setPreviewDismissedForId(selectedResort.id)}
                  className="text-[#8A8A8A] hover:text-white p-0.5 shrink-0 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-1 text-[10px] text-[#A0A0A0] mt-0.5 truncate">
                <MapPin className="h-3 w-3 text-brand-accent shrink-0" />
                <span className="truncate">{selectedResort.location}</span>
              </div>
              <div className="flex items-center justify-between gap-2 mt-2">
                <div className="flex items-center gap-2 text-[10px] font-mono">
                  <span className="text-brand-accent font-bold flex items-center gap-0.5">
                    <Star className="h-3 w-3 fill-brand-accent" />
                    {Number(selectedResort.rating || 4.8).toFixed(1)}
                  </span>
                  <span className="text-[#E5E5E5] font-bold">
                    ${getStartingPrice(selectedResort)}/nt
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Link
                    href={`/resorts/${selectedResort.id}`}
                    className="px-2 py-1 rounded-md border border-white/12 text-[9px] font-bold uppercase tracking-wider text-[#D6D3CE] hover:text-white"
                  >
                    View
                  </Link>
                  <Link
                    href={`/book/${selectedResort.id}`}
                    className="px-2.5 py-1 rounded-md bg-brand-accent hover:bg-brand-accent-hover text-[9px] font-bold uppercase tracking-wider text-white inline-flex items-center gap-0.5"
                  >
                    <span>Book</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
