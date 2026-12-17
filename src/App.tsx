import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Compass,
  Layers,
  Loader2,
  MapPin,
  Navigation,
  Search,
} from 'lucide-react';
import { DaanbantayanMap } from './components/DaanbantayanMap';
import { PlaceAutocompleteBox } from './components/PlaceAutocompleteBox';
import { PlaceInspector } from './components/PlaceInspector';
import { RegionGuidePanel } from './components/RegionGuidePanel';
import { SavedPlacesPanel } from './components/SavedPlacesPanel';
import {
  DAANBANTAYAN_LOCAL_DIRECTORY,
  DAANBANTAYAN_ZONES,
  DaanbantayanZone,
  DirectoryCategory,
  LocalDirectoryEntry,
} from './data/daanbantayanDirectory';
import {
  DiscoveredPlace,
  DiscoveryCategory,
  fetchFullPlaceDetails,
  getMapsApiKey,
  searchNearbyDaanbantayan,
  searchTextDaanbantayan,
} from './services/mapsService';
import {
  clearAllCachedCoordinates,
  getSavedPlaceRecords,
  removePlaceBookmark,
  savePlaceBookmark,
  SavedPlaceRecord,
} from './services/placeCache';

type SidebarTab = 'places' | 'directory' | 'saved';

type SelectedMapItem =
  | { kind: 'google'; item: DiscoveredPlace }
  | { kind: 'local'; item: LocalDirectoryEntry }
  | null;

const GOOGLE_CATEGORIES: Array<{ id: DiscoveryCategory; label: string }> = [
  { id: 'all-tourism', label: 'All Spots' },
  { id: 'stays-resorts', label: 'Resorts & Stays' },
  { id: 'food-dining', label: 'Dining & Cafes' },
  { id: 'attractions-nature', label: 'Attractions' },
  { id: 'ports-services', label: 'Ports & Transit' },
];

const LOCAL_CATEGORIES: Array<{ id: 'all' | DirectoryCategory; label: string }> = [
  { id: 'all', label: 'All Records' },
  { id: 'beach-island', label: 'Beaches & Islands' },
  { id: 'dive-marine', label: 'Dive & Marine' },
  { id: 'port-transit', label: 'Ports & Boats' },
  { id: 'heritage-culture', label: 'Heritage' },
];

export default function App() {
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [activeTab, setActiveTab] = useState<SidebarTab>('places');
  const [showRegionGuide, setShowRegionGuide] = useState(false);

  // Google Maps & Places Discovery state
  const [biasMode, setBiasMode] = useState<'biased' | 'strict'>('biased');
  const [activeZone, setActiveZone] = useState<DaanbantayanZone>(
    DAANBANTAYAN_ZONES[0]
  );
  const [googleCategory, setGoogleCategory] =
    useState<DiscoveryCategory>('all-tourism');
  const [keywordQuery, setKeywordQuery] = useState('');
  const [googlePlaces, setGooglePlaces] = useState<DiscoveredPlace[]>([]);
  const [loadingPlaces, setLoadingPlaces] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [placesError, setPlacesError] = useState<string | null>(null);

  // First-Party Local Directory state
  const [localCategory, setLocalCategory] = useState<'all' | DirectoryCategory>(
    'all'
  );

  // Map Layers & Camera state
  const [showGoogleLayer, setShowGoogleLayer] = useState(true);
  const [showLocalLayer, setShowLocalLayer] = useState(true);
  const [mapType, setMapType] = useState<'roadmap' | 'hybrid'>('roadmap');
  const [selectedItem, setSelectedItem] = useState<SelectedMapItem>(null);
  const [cameraTarget, setCameraTarget] = useState<{
    center: { lat: number; lng: number };
    zoom: number;
    seq: number;
  } | null>(null);
  const currentMapCenterRef = useRef<{ lat: number; lng: number }>(
    DAANBANTAYAN_ZONES[0].center
  );

  // Saved Place IDs & 30-day coordinate cache
  const [savedRecords, setSavedRecords] = useState<SavedPlaceRecord[]>(() =>
    getSavedPlaceRecords()
  );
  const [loadingSavedId, setLoadingSavedId] = useState<string | null>(null);

  const apiKeyMissing = !getMapsApiKey();

  // Listen for Tier 1 & Tier 2 Google Maps quota exhaustion events
  useEffect(() => {
    const onQuotaExceeded = () => {
      setQuotaExceeded(true);
    };
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
    };
  }, []);

  const filteredLocalEntries = useMemo(() => {
    if (localCategory === 'all') return DAANBANTAYAN_LOCAL_DIRECTORY;
    return DAANBANTAYAN_LOCAL_DIRECTORY.filter(
      (entry) => entry.category === localCategory
    );
  }, [localCategory]);

  const savedPlaceIdSet = useMemo(
    () => new Set(savedRecords.map((r) => r.placeId)),
    [savedRecords]
  );

  const runNearbyDiscovery = useCallback(
    async (
      center: { lat: number; lng: number },
      radiusMeters: number,
      category: DiscoveryCategory
    ) => {
      if (apiKeyMissing) return;
      setLoadingPlaces(true);
      setPlacesError(null);
      try {
        const results = await searchNearbyDaanbantayan({
          center,
          radiusMeters,
          category,
          maxResultCount: 16,
        });
        setGooglePlaces(results);
      } catch (err) {
        setPlacesError(
          err instanceof Error
            ? err.message
            : 'Unable to fetch nearby places in Daanbantayan.'
        );
      } finally {
        setLoadingPlaces(false);
      }
    },
    [apiKeyMissing]
  );

  // Initial discovery run once mounted
  const didInitDiscoveryRef = useRef(false);
  useEffect(() => {
    if (didInitDiscoveryRef.current || apiKeyMissing) return;
    didInitDiscoveryRef.current = true;
    void runNearbyDiscovery(
      DAANBANTAYAN_ZONES[0].center,
      DAANBANTAYAN_ZONES[0].searchRadiusMeters,
      'all-tourism'
    );
  }, [apiKeyMissing, runNearbyDiscovery]);

  const handleZoneChange = (zone: DaanbantayanZone) => {
    setActiveZone(zone);
    setSelectedItem(null);
    setCameraTarget((prev) => ({
      center: zone.center,
      zoom: zone.zoom,
      seq: (prev?.seq ?? 0) + 1,
    }));
    setActiveTab('places');
    void runNearbyDiscovery(zone.center, zone.searchRadiusMeters, googleCategory);
  };

  const handleGoogleCategoryChange = (cat: DiscoveryCategory) => {
    setGoogleCategory(cat);
    setSelectedItem(null);
    void runNearbyDiscovery(
      activeZone.center,
      activeZone.searchRadiusMeters,
      cat
    );
  };

  const handleKeywordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = keywordQuery.trim();
    if (!q) {
      void runNearbyDiscovery(
        activeZone.center,
        activeZone.searchRadiusMeters,
        googleCategory
      );
      return;
    }
    setLoadingPlaces(true);
    setPlacesError(null);
    setSelectedItem(null);
    setActiveTab('places');
    try {
      const results = await searchTextDaanbantayan({
        query: q,
        strictBounds: biasMode === 'strict',
      });
      setGooglePlaces(results);
      if (results[0]) {
        setCameraTarget((prev) => ({
          center: results[0].location,
          zoom: 14,
          seq: (prev?.seq ?? 0) + 1,
        }));
      }
    } catch (err) {
      setPlacesError(
        err instanceof Error
          ? err.message
          : 'Text search could not be completed.'
      );
    } finally {
      setLoadingPlaces(false);
    }
  };

  const handleAutocompletePlace = useCallback((place: DiscoveredPlace) => {
    setPlacesError(null);
    setActiveTab('places');
    setShowGoogleLayer(true);
    setGooglePlaces((prev) => {
      const exists = prev.some((p) => p.id === place.id);
      return exists
        ? prev.map((p) => (p.id === place.id ? place : p))
        : [place, ...prev];
    });
    setSelectedItem({ kind: 'google', item: place });
    setCameraTarget((prev) => ({
      center: place.location,
      zoom: 15,
      seq: (prev?.seq ?? 0) + 1,
    }));
  }, []);

  const handleLoadFullDetails = async (place: DiscoveredPlace) => {
    setLoadingDetails(true);
    setPlacesError(null);
    try {
      const enriched = await fetchFullPlaceDetails(place.placeInstance);
      setGooglePlaces((prev) =>
        prev.map((p) => (p.id === enriched.id ? enriched : p))
      );
      setSelectedItem({ kind: 'google', item: enriched });
    } catch (err) {
      setPlacesError(
        err instanceof Error
          ? err.message
          : 'Unable to fetch full place details.'
      );
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleToggleSavePlace = (place: DiscoveredPlace) => {
    if (savedPlaceIdSet.has(place.id)) {
      setSavedRecords(removePlaceBookmark(place.id));
    } else {
      setSavedRecords(savePlaceBookmark(place.id, place.location));
    }
  };

  const handleLoadSavedLivePlace = async (record: SavedPlaceRecord) => {
    setLoadingSavedId(record.placeId);
    setPlacesError(null);
    try {
      const livePlace = await fetchFullPlaceDetails(record.placeId);
      // Refresh 30-day cached coordinate timestamp with fresh location
      setSavedRecords(savePlaceBookmark(livePlace.id, livePlace.location));
      setGooglePlaces((prev) => {
        const exists = prev.some((p) => p.id === livePlace.id);
        return exists
          ? prev.map((p) => (p.id === livePlace.id ? livePlace : p))
          : [livePlace, ...prev];
      });
      setShowGoogleLayer(true);
      setSelectedItem({ kind: 'google', item: livePlace });
      setActiveTab('places');
    } catch (err) {
      setPlacesError(
        err instanceof Error
          ? err.message
          : 'Unable to load live place details from saved Place ID.'
      );
    } finally {
      setLoadingSavedId(null);
    }
  };

  const handleExploreNearbyFromLocal = (entry: LocalDirectoryEntry) => {
    setSelectedItem(null);
    setActiveTab('places');
    setShowGoogleLayer(true);
    setCameraTarget((prev) => ({
      center: entry.coordinates,
      zoom: 15,
      seq: (prev?.seq ?? 0) + 1,
    }));
    void runNearbyDiscovery(entry.coordinates, 3500, 'all-tourism');
  };

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-slate-50 text-slate-900">
      {/* Demo Key Quota Defense Banner */}
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Three-Zone Top Bar Contract */}
      <header className="flex h-16 shrink-0 items-center justify-between gap-8 border-b border-slate-200 bg-white px-5 md:px-6">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setSelectedItem(null);
            handleZoneChange(DAANBANTAYAN_ZONES[0]);
          }}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          Daanbantayan Atlas
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => setActiveTab('places')}
            className={`transition-colors hover:text-slate-900 whitespace-nowrap shrink-0 ${
              activeTab === 'places'
                ? 'text-slate-900 underline decoration-teal-600 decoration-2 underline-offset-8'
                : ''
            }`}
          >
            Map Explorer
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('directory')}
            className={`transition-colors hover:text-slate-900 whitespace-nowrap shrink-0 ${
              activeTab === 'directory'
                ? 'text-slate-900 underline decoration-teal-600 decoration-2 underline-offset-8'
                : ''
            }`}
          >
            Local Directory
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            className={`transition-colors hover:text-slate-900 whitespace-nowrap shrink-0 ${
              activeTab === 'saved'
                ? 'text-slate-900 underline decoration-teal-600 decoration-2 underline-offset-8'
                : ''
            }`}
          >
            Saved Spots
          </button>
          <button
            type="button"
            onClick={() => setShowRegionGuide(true)}
            className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            Region Guide
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab('places');
              setShowGoogleLayer(true);
              void runNearbyDiscovery(
                currentMapCenterRef.current,
                5000,
                googleCategory
              );
            }}
            disabled={loadingPlaces || apiKeyMissing}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {loadingPlaces ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Navigation className="h-3.5 w-3.5" />
            )}
            Search This Area
          </button>
        </div>
      </header>

      {/* Main Split Cartographic Workspace */}
      <main className="flex min-h-0 flex-1 flex-col-reverse lg:flex-row">
        {/* Left Discovery & Directory Sidebar */}
        <aside className="flex h-[52vh] w-full flex-col border-t border-slate-200 bg-white lg:h-full lg:w-[440px] lg:shrink-0 lg:border-r lg:border-t-0">
          {selectedItem ? (
            <PlaceInspector
              selection={selectedItem}
              isSaved={
                selectedItem.kind === 'google'
                  ? savedPlaceIdSet.has(selectedItem.item.id)
                  : false
              }
              loadingDetails={loadingDetails}
              onBack={() => setSelectedItem(null)}
              onLoadFullDetails={handleLoadFullDetails}
              onToggleSave={handleToggleSavePlace}
              onExploreNearbyLocal={handleExploreNearbyFromLocal}
            />
          ) : (
            <>
              {/* Search & Location Biasing Controls */}
              <div className="space-y-3 border-b border-slate-200 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800">
                    Daanbantayan, Cebu Search
                  </span>
                  <div
                    className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[11px]"
                    role="group"
                    aria-label="Autocomplete location constraint mode"
                  >
                    <button
                      type="button"
                      onClick={() => setBiasMode('biased')}
                      className={`rounded-md px-2.5 py-1 font-medium transition-colors whitespace-nowrap ${
                        biasMode === 'biased'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Biased 26km
                    </button>
                    <button
                      type="button"
                      onClick={() => setBiasMode('strict')}
                      className={`rounded-md px-2.5 py-1 font-medium transition-colors whitespace-nowrap ${
                        biasMode === 'strict'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Strict Bounds
                    </button>
                  </div>
                </div>

                {!apiKeyMissing ? (
                  <PlaceAutocompleteBox
                    biasMode={biasMode}
                    onPlaceSelected={handleAutocompletePlace}
                    onError={(msg) => setPlacesError(msg)}
                  />
                ) : (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    VITE_GOOGLE_MAPS_API_KEY is missing. Configure your Google
                    Maps Platform secret to enable live Places discovery.
                  </div>
                )}

                {/* Segmented Sidebar Tabs */}
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('places')}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      activeTab === 'places'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Google Places
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('directory')}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      activeTab === 'directory'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Local Directory
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('saved')}
                    className={`inline-flex items-center justify-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      activeTab === 'saved'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Bookmark className="h-3 w-3" />
                    Saved ({savedRecords.length})
                  </button>
                </div>
              </div>

              {/* Tab Content */}
              {activeTab === 'places' && (
                <div className="flex min-h-0 flex-1 flex-col">
                  <div className="space-y-2.5 border-b border-slate-200 px-4 py-3">
                    <form onSubmit={handleKeywordSubmit} className="flex gap-2">
                      <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="text"
                          value={keywordQuery}
                          onChange={(e) => setKeywordQuery(e.target.value)}
                          placeholder="Filter by keyword (e.g. dive shop, beach)"
                          className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={loadingPlaces || apiKeyMissing}
                        className="h-8 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        Find
                      </button>
                    </form>

                    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                      {GOOGLE_CATEGORIES.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => handleGoogleCategoryChange(cat.id)}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            googleCategory === cat.id
                              ? 'bg-teal-700 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {placesError && (
                    <div className="border-b border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-800">
                      {placesError}
                    </div>
                  )}

                  <div className="flex-1 overflow-y-auto">
                    {loadingPlaces ? (
                      <div className="divide-y divide-slate-100 px-4">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <div key={idx} className="animate-pulse py-4">
                            <div className="h-3 w-24 rounded bg-slate-200" />
                            <div className="mt-2 h-4 w-52 rounded bg-slate-200" />
                            <div className="mt-2 h-3 w-64 rounded bg-slate-100" />
                          </div>
                        ))}
                      </div>
                    ) : googlePlaces.length === 0 ? (
                      <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                        <MapPin className="h-7 w-7 text-slate-300" />
                        <p className="mt-3 text-sm font-medium text-slate-800">
                          No Google Places loaded for this zone
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Select a Daanbantayan zone on the map or search using
                          the autocomplete field above.
                        </p>
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-200">
                        {googlePlaces.map((place) => {
                          const isBookmarked = savedPlaceIdSet.has(place.id);
                          return (
                            <button
                              key={place.id}
                              type="button"
                              onClick={() =>
                                setSelectedItem({ kind: 'google', item: place })
                              }
                              className="w-full px-4 py-3.5 text-left transition-colors hover:bg-slate-50"
                            >
                              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                                <span className="truncate">
                                  {place.primaryTypeDisplayName ?? 'Place'}
                                  {place.businessStatus === 'OPERATIONAL' &&
                                    ' · Operational'}
                                </span>
                                {isBookmarked && (
                                  <span className="inline-flex items-center gap-1 font-medium text-teal-700 shrink-0">
                                    <Bookmark className="h-3 w-3 fill-teal-700" />
                                    Saved
                                  </span>
                                )}
                              </div>
                              <div className="mt-1 text-sm font-semibold text-slate-900">
                                {place.displayName}
                              </div>
                              <div className="mt-0.5 truncate text-xs text-slate-600">
                                {place.formattedAddress}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'directory' && (
                <div className="flex min-h-0 flex-1 flex-col">
                  <div className="space-y-2 border-b border-slate-200 px-4 py-3">
                    <p className="text-xs leading-relaxed text-slate-600">
                      First-party barangay tourism records managed separately
                      from Google Maps Platform data.
                    </p>
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                      {LOCAL_CATEGORIES.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setLocalCategory(cat.id)}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            localCategory === cat.id
                              ? 'bg-slate-900 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex-1 divide-y divide-slate-200 overflow-y-auto">
                    {filteredLocalEntries.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => {
                          setShowLocalLayer(true);
                          setSelectedItem({ kind: 'local', item: entry });
                        }}
                        className="flex w-full items-start gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-slate-50"
                      >
                        <div className="h-16 w-20 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-100">
                          {entry.imageUrl ? (
                            <img
                              src={entry.imageUrl}
                              alt={entry.title}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-slate-400">
                              <Compass className="h-5 w-5" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <span>{entry.categoryLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{entry.barangay}</span>
                          </div>
                          <div className="mt-0.5 text-sm font-semibold text-slate-900">
                            {entry.title}
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                            {entry.summary}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'saved' && (
                <SavedPlacesPanel
                  records={savedRecords}
                  loadingPlaceId={loadingSavedId}
                  onFetchLivePlace={handleLoadSavedLivePlace}
                  onRemoveBookmark={(id) =>
                    setSavedRecords(removePlaceBookmark(id))
                  }
                  onClearCachedCoords={() =>
                    setSavedRecords(clearAllCachedCoordinates())
                  }
                />
              )}
            </>
          )}
        </aside>

        {/* Right Interactive Google Map Viewport */}
        <section className="relative h-[48vh] min-h-[320px] flex-1 lg:h-full">
          {/* Floating Zone & Layer Toolbar */}
          <div className="pointer-events-none absolute left-3 right-3 top-3 z-10 flex flex-wrap items-center justify-between gap-2">
            <div className="pointer-events-auto flex items-center gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-white/95 p-1 shadow-sm backdrop-blur-xs">
              {DAANBANTAYAN_ZONES.map((zone) => (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => handleZoneChange(zone)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    activeZone.id === zone.id
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {zone.label}
                </button>
              ))}
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white/95 p-1 shadow-sm backdrop-blur-xs">
              <button
                type="button"
                onClick={() => setShowGoogleLayer((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  showGoogleLayer
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <MapPin className="h-3.5 w-3.5" />
                Places ({googlePlaces.length})
              </button>
              <button
                type="button"
                onClick={() => setShowLocalLayer((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  showLocalLayer
                    ? 'bg-amber-50 text-amber-900'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Compass className="h-3.5 w-3.5" />
                Directory ({filteredLocalEntries.length})
              </button>
              <button
                type="button"
                onClick={() =>
                  setMapType((t) => (t === 'roadmap' ? 'hybrid' : 'roadmap'))
                }
                className="inline-flex items-center gap-1 rounded-md border-l border-slate-200 pl-2.5 pr-2 py-1 text-xs font-medium text-slate-700 hover:text-slate-950 whitespace-nowrap shrink-0"
              >
                <Layers className="h-3.5 w-3.5" />
                {mapType === 'roadmap' ? 'Satellite' : 'Map'}
              </button>
            </div>
          </div>

          {!apiKeyMissing ? (
            <DaanbantayanMap
              googlePlaces={googlePlaces}
              localEntries={filteredLocalEntries}
              showGoogleLayer={showGoogleLayer}
              showLocalLayer={showLocalLayer}
              selectedItem={selectedItem}
              cameraTarget={cameraTarget}
              mapType={mapType}
              strictViewportBounds={biasMode === 'strict'}
              onSelectGooglePlace={(place) => {
                setSelectedItem({ kind: 'google', item: place });
              }}
              onSelectLocalEntry={(entry) => {
                setSelectedItem({ kind: 'local', item: entry });
              }}
              onMapIdleBounds={(center) => {
                currentMapCenterRef.current = center;
              }}
              onMapError={(msg) => setPlacesError(msg)}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-slate-100 p-8 text-center">
              <div className="max-w-md space-y-2">
                <p className="text-base font-semibold text-slate-900">
                  Google Maps API key required
                </p>
                <p className="text-sm text-slate-600">
                  Set <span className="font-mono">VITE_GOOGLE_MAPS_API_KEY</span>{' '}
                  in your environment secrets to render the Daanbantayan map and
                  Places discovery layers.
                </p>
              </div>
            </div>
          )}
        </section>
      </main>

      {showRegionGuide && (
        <RegionGuidePanel
          onClose={() => setShowRegionGuide(false)}
          onSelectZone={handleZoneChange}
        />
      )}
    </div>
  );
}
