import { Compass, Navigation, X } from 'lucide-react';
import { DAANBANTAYAN_ZONES, DaanbantayanZone } from '../data/daanbantayanDirectory';

interface RegionGuidePanelProps {
  onClose: () => void;
  onSelectZone: (zone: DaanbantayanZone) => void;
}

export function RegionGuidePanel({
  onClose,
  onSelectZone,
}: RegionGuidePanelProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Daanbantayan, Cebu Tourism Region Guide"
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Compass className="h-4 w-4 text-teal-700" />
            <span>Daanbantayan, Northern Cebu</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close region guide"
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
          <img
            src="/src/assets/images/daanbantayan_malapascua_coast_1797476203699.jpg"
            alt="Bounty Beach shoreline on Malapascua Island, Daanbantayan, Cebu"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
          <div className="absolute bottom-5 left-6 right-6 text-white">
            <p className="text-xs font-medium text-white/85">
              11.2535° N, 124.0016° E · Visayan Sea
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight [text-wrap:balance]">
              Northernmost coastal municipality of Cebu and gateway to Malapascua &amp; Carnaza
            </h2>
          </div>
        </div>

        <div className="space-y-6 p-6">
          <p className="text-sm leading-relaxed text-slate-700">
            Daanbantayan anchors the northern tip of Cebu Island, spanning
            mainland heritage towns around Poblacion, embarkation ports at Maya
            and Tapilon, and offshore coral islands across the Visayan Sea. All
            autocomplete predictions and nearby discovery calls in this explorer
            are strictly biased or bounded to Daanbantayan coordinates.
          </p>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Jump to a Municipal Zone
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {DAANBANTAYAN_ZONES.filter((z) => z.id !== 'overview').map(
                (zone) => (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() => {
                      onSelectZone(zone);
                      onClose();
                    }}
                    className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-left transition-colors hover:border-teal-600 hover:bg-slate-50"
                  >
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        {zone.label}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {zone.barangay} ·{' '}
                        <span className="font-mono-tabular">
                          {zone.center.lat.toFixed(3)}, {zone.center.lng.toFixed(3)}
                        </span>
                      </div>
                    </div>
                    <Navigation className="h-4 w-4 shrink-0 text-teal-700" />
                  </button>
                )
              )}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-500">
            Live commercial listings, ratings, photos, and opening hours are
            retrieved directly from Google Maps Platform Places API (New) using
            strict field masking. Barangay port schedules and sanctuary notes
            are maintained separately in a first-party local JSON directory.
          </div>
        </div>
      </div>
    </div>
  );
}
