import { Clock, Loader2, MapPin, Trash2 } from 'lucide-react';
import {
  getRemainingCoordTtlLabel,
  SavedPlaceRecord,
} from '../services/placeCache';

interface SavedPlacesPanelProps {
  records: SavedPlaceRecord[];
  loadingPlaceId: string | null;
  onFetchLivePlace: (record: SavedPlaceRecord) => void;
  onRemoveBookmark: (placeId: string) => void;
  onClearCachedCoords: () => void;
}

export function SavedPlacesPanel({
  records,
  loadingPlaceId,
  onFetchLivePlace,
  onRemoveBookmark,
  onClearCachedCoords,
}: SavedPlacesPanelProps) {
  const cachedCoordCount = records.filter((r) => Boolean(r.cachedLocation)).length;

  return (
    <div className="flex h-full flex-col overflow-y-auto p-5">
      <div className="border-b border-slate-200 pb-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">
            Saved Place IDs
          </h2>
          {cachedCoordCount > 0 && (
            <button
              type="button"
              onClick={onClearCachedCoords}
              className="text-xs font-medium text-slate-600 underline-offset-2 hover:text-slate-900 hover:underline whitespace-nowrap shrink-0"
            >
              Purge coordinate cache ({cachedCoordCount})
            </button>
          )}
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
          Place IDs are stored indefinitely. Latitude/longitude coordinates are
          cached locally for up to 30 consecutive calendar days and purged
          automatically on expiry. Place names, ratings, photos, and hours are
          never cached and are fetched live via{' '}
          <span className="font-mono text-[11px]">Place.fetchFields()</span>.
        </p>
      </div>

      {records.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
          <MapPin className="h-7 w-7 text-slate-300" />
          <p className="mt-3 text-sm font-medium text-slate-800">
            No saved Place IDs yet
          </p>
          <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
            Search or click any Google Places marker in Daanbantayan and select
            &ldquo;Save Place ID&rdquo; to bookmark it here.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200">
          {records.map((rec) => {
            const isLoading = loadingPlaceId === rec.placeId;
            return (
              <div key={rec.placeId} className="py-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-mono text-xs font-medium text-slate-900">
                      {rec.placeId}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                      <span className="tabular-nums">
                        Saved {new Date(rec.savedAt).toLocaleDateString()}
                      </span>
                      <span aria-hidden="true">·</span>
                      {rec.cachedLocation ? (
                        <span className="inline-flex items-center gap-1 font-mono-tabular text-teal-700">
                          <Clock className="h-3 w-3" />
                          {rec.cachedLocation.lat.toFixed(4)},{' '}
                          {rec.cachedLocation.lng.toFixed(4)} (
                          {getRemainingCoordTtlLabel(rec.cachedLocation.cachedAt)})
                        </span>
                      ) : (
                        <span>Coordinates expired / cleared</span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveBookmark(rec.placeId)}
                    aria-label={`Remove ${rec.placeId}`}
                    className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => onFetchLivePlace(rec)}
                    disabled={isLoading}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap"
                  >
                    {isLoading && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    Load Live Details &amp; Show on Map
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
