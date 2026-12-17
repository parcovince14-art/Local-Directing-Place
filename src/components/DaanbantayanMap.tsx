import { useEffect, useRef, useState } from 'react';
import {
  DAANBANTAYAN_OVERVIEW_CENTER,
  DAANBANTAYAN_STRICT_BOUNDS,
  LocalDirectoryEntry,
} from '../data/daanbantayanDirectory';
import {
  checkAndNotifyQuotaError,
  DiscoveredPlace,
  GMP_ATTRIBUTION_ID,
  loadCoreMapLibraries,
} from '../services/mapsService';

interface DaanbantayanMapProps {
  googlePlaces: DiscoveredPlace[];
  localEntries: LocalDirectoryEntry[];
  showGoogleLayer: boolean;
  showLocalLayer: boolean;
  selectedItem:
    | { kind: 'google'; item: DiscoveredPlace }
    | { kind: 'local'; item: LocalDirectoryEntry }
    | null;
  cameraTarget: {
    center: { lat: number; lng: number };
    zoom: number;
    seq: number;
  } | null;
  mapType: 'roadmap' | 'hybrid';
  strictViewportBounds: boolean;
  onSelectGooglePlace: (place: DiscoveredPlace) => void;
  onSelectLocalEntry: (entry: LocalDirectoryEntry) => void;
  onMapIdleBounds?: (center: { lat: number; lng: number }) => void;
  onMapError: (message: string) => void;
}

export function DaanbantayanMap({
  googlePlaces,
  localEntries,
  showGoogleLayer,
  showLocalLayer,
  selectedItem,
  cameraTarget,
  mapType,
  strictViewportBounds,
  onSelectGooglePlace,
  onSelectLocalEntry,
  onMapIdleBounds,
  onMapError,
}: DaanbantayanMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null);
  const markerLibRef = useRef<google.maps.MarkerLibrary | null>(null);
  const markersRef = useRef<google.maps.marker.AdvancedMarkerElement[]>([]);
  const [mapReady, setMapReady] = useState(false);

  const onSelectGoogleRef = useRef(onSelectGooglePlace);
  const onSelectLocalRef = useRef(onSelectLocalEntry);
  const onIdleRef = useRef(onMapIdleBounds);
  const onErrorRef = useRef(onMapError);

  useEffect(() => {
    onSelectGoogleRef.current = onSelectGooglePlace;
  }, [onSelectGooglePlace]);

  useEffect(() => {
    onSelectLocalRef.current = onSelectLocalEntry;
  }, [onSelectLocalEntry]);

  useEffect(() => {
    onIdleRef.current = onMapIdleBounds;
  }, [onMapIdleBounds]);

  useEffect(() => {
    onErrorRef.current = onMapError;
  }, [onMapError]);

  // Initialize base map via importLibrary('maps') and marker library via importLibrary('marker')
  useEffect(() => {
    let active = true;
    const el = containerRef.current;
    if (!el) return;

    async function initMap() {
      try {
        const { mapsLib, markerLib } = await loadCoreMapLibraries();
        if (!active || !el) return;

        markerLibRef.current = markerLib;

        const mapOptions = {
          center: DAANBANTAYAN_OVERVIEW_CENTER,
          zoom: 12,
          mapId: 'DEMO_MAP_ID',
          mapTypeId: 'roadmap',
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
          zoomControl: true,
          gestureHandling: 'greedy',
          internalUsageAttributionIds: [GMP_ATTRIBUTION_ID],
        } as google.maps.MapOptions;

        const map = new mapsLib.Map(el, mapOptions);
        mapRef.current = map;
        infoWindowRef.current = new mapsLib.InfoWindow({
          maxWidth: 280,
        });

        map.addListener('idle', () => {
          const center = map.getCenter();
          if (center && onIdleRef.current) {
            onIdleRef.current({ lat: center.lat(), lng: center.lng() });
          }
        });

        setMapReady(true);
      } catch (err) {
        checkAndNotifyQuotaError(err);
        if (active) {
          onErrorRef.current(
            err instanceof Error
              ? err.message
              : 'Failed to initialize Google Map for Daanbantayan.'
          );
        }
      }
    }

    void initMap();

    return () => {
      active = false;
      for (const marker of markersRef.current) {
        marker.map = null;
      }
      markersRef.current = [];
      infoWindowRef.current?.close();
      mapRef.current = null;
    };
  }, []);

  // Update mapTypeId and viewport restriction when toggled
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    map.setMapTypeId(mapType);
    map.setOptions({
      restriction: strictViewportBounds
        ? { latLngBounds: DAANBANTAYAN_STRICT_BOUNDS, strictBounds: false }
        : {
            latLngBounds: {
              north: 11.75,
              south: 10.95,
              east: 124.45,
              west: 123.65,
            },
            strictBounds: false,
          },
    });
  }, [mapReady, mapType, strictViewportBounds]);

  // Pan/zoom when cameraTarget updates
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !cameraTarget) return;
    map.panTo(cameraTarget.center);
    map.setZoom(cameraTarget.zoom);
  }, [mapReady, cameraTarget]);

  // Render AdvancedMarkerElement pins whenever data or selection changes
  useEffect(() => {
    const map = mapRef.current;
    const markerLib = markerLibRef.current;
    if (!map || !markerLib || !mapReady) return;

    for (const marker of markersRef.current) {
      marker.map = null;
    }
    markersRef.current = [];

    const { AdvancedMarkerElement } = markerLib;

    if (showLocalLayer) {
      for (const entry of localEntries) {
        const isSelected =
          selectedItem?.kind === 'local' && selectedItem.item.id === entry.id;
        const pinEl = buildCustomPinElement({
          kind: 'local',
          label: entry.title,
          selected: isSelected,
        });

        const marker = new AdvancedMarkerElement({
          map,
          position: entry.coordinates,
          title: entry.title,
          zIndex: isSelected ? 120 : 20,
        });
        marker.append(pinEl);

        pinEl.addEventListener('click', (e) => {
          e.stopPropagation();
          onSelectLocalRef.current(entry);
        });

        markersRef.current.push(marker);
      }
    }

    if (showGoogleLayer) {
      for (const place of googlePlaces) {
        const isSelected =
          selectedItem?.kind === 'google' && selectedItem.item.id === place.id;
        const pinEl = buildCustomPinElement({
          kind: 'google',
          label: place.displayName,
          selected: isSelected,
        });

        const marker = new AdvancedMarkerElement({
          map,
          position: place.location,
          title: place.displayName,
          zIndex: isSelected ? 150 : 40,
        });
        marker.append(pinEl);

        pinEl.addEventListener('click', (e) => {
          e.stopPropagation();
          onSelectGoogleRef.current(place);
        });

        markersRef.current.push(marker);
      }
    }
  }, [
    mapReady,
    googlePlaces,
    localEntries,
    showGoogleLayer,
    showLocalLayer,
    selectedItem,
  ]);

  // Open InfoWindow and center camera when selectedItem changes
  useEffect(() => {
    const map = mapRef.current;
    const infoWindow = infoWindowRef.current;
    if (!map || !infoWindow || !mapReady) return;

    if (!selectedItem) {
      infoWindow.close();
      return;
    }

    const pos =
      selectedItem.kind === 'google'
        ? selectedItem.item.location
        : selectedItem.item.coordinates;

    if (selectedItem.kind === 'google' && selectedItem.item.viewport) {
      map.fitBounds(selectedItem.item.viewport, 60);
    } else {
      map.panTo(pos);
      if ((map.getZoom() ?? 12) < 14) {
        map.setZoom(15);
      }
    }

    const wrapper = document.createElement('div');
    wrapper.style.fontFamily = 'DM Sans, system-ui, sans-serif';
    wrapper.style.padding = '2px 4px';

    const sourceTag = document.createElement('div');
    sourceTag.style.fontSize = '11px';
    sourceTag.style.fontWeight = '600';
    sourceTag.style.color =
      selectedItem.kind === 'google' ? '#0D9488' : '#B45309';
    sourceTag.textContent =
      selectedItem.kind === 'google'
        ? selectedItem.item.primaryTypeDisplayName ?? 'Google Places'
        : `Barangay Directory · ${selectedItem.item.categoryLabel}`;

    const title = document.createElement('div');
    title.style.fontSize = '14px';
    title.style.fontWeight = '700';
    title.style.color = '#0F172A';
    title.style.marginTop = '2px';
    title.textContent =
      selectedItem.kind === 'google'
        ? selectedItem.item.displayName
        : selectedItem.item.title;

    const subtitle = document.createElement('div');
    subtitle.style.fontSize = '12px';
    subtitle.style.color = '#475569';
    subtitle.style.marginTop = '3px';
    subtitle.textContent =
      selectedItem.kind === 'google'
        ? selectedItem.item.formattedAddress
        : selectedItem.item.barangay;

    wrapper.append(sourceTag, title, subtitle);

    if (selectedItem.kind === 'google' && selectedItem.item.googleMapsURI) {
      const link = document.createElement('a');
      link.href = selectedItem.item.googleMapsURI;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = 'Open in Google Maps';
      link.style.display = 'inline-block';
      link.style.marginTop = '6px';
      link.style.fontSize = '12px';
      link.style.fontWeight = '600';
      link.style.color = '#0D9488';
      link.style.textDecoration = 'underline';
      wrapper.appendChild(link);
    }

    infoWindow.setContent(wrapper);
    infoWindow.setPosition(pos);
    infoWindow.open({ map, shouldFocus: false });
  }, [mapReady, selectedItem]);

  return (
    <div className="relative h-full w-full bg-slate-100">
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label="Interactive tourism discovery map of Daanbantayan, Cebu"
      />
      {!mapReady && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-100/80 text-sm text-slate-600">
          Initializing Daanbantayan vector map...
        </div>
      )}
    </div>
  );
}

function buildCustomPinElement(params: {
  kind: 'google' | 'local';
  label: string;
  selected: boolean;
}): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.setAttribute('aria-label', params.label);
  btn.style.cursor = 'pointer';
  btn.style.display = 'inline-flex';
  btn.style.alignItems = 'center';
  btn.style.justifyContent = 'center';
  btn.style.border = params.selected ? '2.5px solid #FFFFFF' : '2px solid #FFFFFF';
  btn.style.boxShadow = params.selected
    ? '0 6px 18px rgba(15, 23, 42, 0.35)'
    : '0 2px 8px rgba(15, 23, 42, 0.25)';
  btn.style.transition = 'transform 150ms cubic-bezier(0.16, 1, 0.3, 1)';
  btn.style.transform = params.selected ? 'scale(1.2)' : 'scale(1)';

  if (params.kind === 'google') {
    btn.style.width = params.selected ? '32px' : '26px';
    btn.style.height = params.selected ? '32px' : '26px';
    btn.style.borderRadius = '9999px';
    btn.style.backgroundColor = params.selected ? '#0F172A' : '#0D9488';
    btn.innerHTML =
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';
  } else {
    btn.style.width = params.selected ? '30px' : '24px';
    btn.style.height = params.selected ? '30px' : '24px';
    btn.style.borderRadius = '6px';
    btn.style.backgroundColor = params.selected ? '#B45309' : '#0B253A';
    btn.innerHTML =
      '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#FCD34D" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>';
  }

  return btn;
}
