import { useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Compass,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  Phone,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { LocalDirectoryEntry } from '../data/daanbantayanDirectory';
import { DiscoveredPlace } from '../services/mapsService';

interface PlaceInspectorProps {
  selection:
    | { kind: 'google'; item: DiscoveredPlace }
    | { kind: 'local'; item: LocalDirectoryEntry };
  isSaved: boolean;
  loadingDetails: boolean;
  onBack: () => void;
  onLoadFullDetails: (place: DiscoveredPlace) => void;
  onToggleSave: (place: DiscoveredPlace) => void;
  onExploreNearbyLocal: (entry: LocalDirectoryEntry) => void;
}

export function PlaceInspector({
  selection,
  isSaved,
  loadingDetails,
  onBack,
  onLoadFullDetails,
  onToggleSave,
  onExploreNearbyLocal,
}: PlaceInspectorProps) {
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});

  if (selection.kind === 'local') {
    const entry = selection.item;
    const showFallback = !entry.imageUrl || imgFailed[entry.id];

    return (
      <div className="flex h-full flex-col overflow-y-auto bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to list
          </button>
          <span className="text-xs font-medium text-amber-800 whitespace-nowrap shrink-0">
            First-Party Directory
          </span>
        </div>

        <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
          {!showFallback ? (
            <img
              src={entry.imageUrl}
              alt={entry.title}
              referrerPolicy="no-referrer"
              onError={() =>
                setImgFailed((prev) => ({ ...prev, [entry.id]: true }))
              }
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 px-6 text-center">
              <Compass className="h-8 w-8 text-slate-500" />
              <p className="mt-2 text-sm font-medium text-slate-700">
                {entry.title}
              </p>
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/65 via-black/25 to-transparent" />
          {entry.imageCaption && !showFallback && (
            <p className="absolute bottom-2.5 left-4 right-4 text-xs text-white/90">
              {entry.imageCaption}
            </p>
          )}
        </div>

        <div className="space-y-5 p-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{entry.categoryLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{entry.barangay}</span>
            </div>
            <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-slate-900">
              {entry.title}
            </h2>
            <p className="mt-1 font-mono-tabular text-xs text-slate-500">
              {entry.coordinates.lat.toFixed(5)}° N,{' '}
              {entry.coordinates.lng.toFixed(5)}° E
            </p>
          </div>

          <p className="text-sm leading-relaxed text-slate-700">
            {entry.summary}
          </p>

          <div className="divide-y divide-slate-200 border-y border-slate-200 text-sm">
            <div className="py-3">
              <div className="text-xs font-medium text-slate-500">
                Access &amp; Transport
              </div>
              <div className="mt-1 text-slate-800">{entry.travelAccess}</div>
            </div>
            <div className="py-3">
              <div className="text-xs font-medium text-slate-500">
                Recommended Window
              </div>
              <div className="mt-1 text-slate-800">{entry.bestWindow}</div>
            </div>
            <div className="py-3">
              <div className="text-xs font-medium text-slate-500">
                Local &amp; Sanctuary Notes
              </div>
              <div className="mt-1 text-slate-800">
                {entry.environmentalNote}
              </div>
            </div>
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={() => onExploreNearbyLocal(entry)}
              className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
            >
              Discover Nearby Google Places
            </button>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-500">
              Independent local barangay record managed separately from Google
              Maps Platform place attributes.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const place = selection.item;

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-white">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to list
        </button>

        <button
          type="button"
          onClick={() => onToggleSave(place)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            isSaved
              ? 'border-teal-700 bg-teal-50 text-teal-800'
              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          {isSaved ? (
            <>
              <BookmarkCheck className="h-3.5 w-3.5" />
              Saved Place ID
            </>
          ) : (
            <>
              <Bookmark className="h-3.5 w-3.5" />
              Save Place ID
            </>
          )}
        </button>
      </div>

      <div className="space-y-5 p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>{place.primaryTypeDisplayName ?? 'Google Place'}</span>
            {place.businessStatus && (
              <>
                <span aria-hidden="true">·</span>
                <span>{formatBusinessStatus(place.businessStatus)}</span>
              </>
            )}
            {place.rating != null && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-medium text-slate-800 tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                  {place.rating.toFixed(1)}
                  {place.userRatingCount != null && (
                    <span className="font-normal text-slate-500">
                      ({place.userRatingCount.toLocaleString()})
                    </span>
                  )}
                </span>
              </>
            )}
          </div>

          <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-slate-900">
            {place.displayName}
          </h2>

          <p className="mt-1.5 flex items-start gap-1.5 text-sm text-slate-600">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            <span>{place.formattedAddress}</span>
          </p>

          <p className="mt-1 font-mono-tabular text-xs text-slate-500">
            {place.location.lat.toFixed(5)}° N, {place.location.lng.toFixed(5)}° E
          </p>
        </div>

        {!place.hasFullDetails && (
          <div className="border-y border-slate-200 py-3.5">
            <p className="text-xs text-slate-600">
              Currently displaying masked preview fields (
              <span className="font-mono text-[11px] text-slate-700">
                {place.fieldsLoaded.join(', ')}
              </span>
              ). Load full place details on demand when needed.
            </p>
            <button
              type="button"
              onClick={() => onLoadFullDetails(place)}
              disabled={loadingDetails}
              className="mt-2.5 inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-800 disabled:opacity-60 whitespace-nowrap"
            >
              {loadingDetails && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {loadingDetails
                ? 'Fetching via Place.fetchFields()...'
                : 'Fetch Hours, Photos & Reviews'}
            </button>
          </div>
        )}

        {place.editorialSummary && (
          <p className="text-sm leading-relaxed text-slate-700">
            {place.editorialSummary}
          </p>
        )}

        {place.photos && place.photos.length > 0 && (
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold tracking-wide text-slate-500">
              Place Photos
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {place.photos.map((photo, index) => {
                const key = `${place.id}-photo-${index}`;
                const broken = imgFailed[key];
                return (
                  <div key={key} className="space-y-1">
                    <div className="aspect-[4/3] overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                      {!broken ? (
                        <img
                          src={photo.uri}
                          alt={`${place.displayName} photo ${index + 1}`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setImgFailed((prev) => ({ ...prev, [key]: true }))
                          }
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-slate-500">
                          Photo unavailable
                        </div>
                      )}
                    </div>
                    {photo.attributions.length > 0 && (
                      <div className="truncate text-[11px] text-slate-500">
                        Photo:{' '}
                        {photo.attributions.map((attr, aIdx) => (
                          <span key={`${key}-attr-${aIdx}`}>
                            {aIdx > 0 && ', '}
                            {attr.uri ? (
                              <a
                                href={attr.uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="underline hover:text-slate-700"
                              >
                                {attr.displayName}
                              </a>
                            ) : (
                              attr.displayName
                            )}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {(place.nationalPhoneNumber ||
          place.websiteURI ||
          place.googleMapsURI ||
          (place.weekdayDescriptions && place.weekdayDescriptions.length > 0)) && (
          <div className="divide-y divide-slate-200 border-y border-slate-200 text-sm">
            {place.nationalPhoneNumber && (
              <div className="flex items-center justify-between py-2.5">
                <span className="inline-flex items-center gap-1.5 text-slate-500">
                  <Phone className="h-3.5 w-3.5" />
                  Phone
                </span>
                <a
                  href={`tel:${place.nationalPhoneNumber}`}
                  className="font-mono-tabular font-medium text-slate-900 hover:underline"
                >
                  {place.nationalPhoneNumber}
                </a>
              </div>
            )}

            {place.websiteURI && (
              <div className="flex items-center justify-between gap-4 py-2.5">
                <span className="inline-flex items-center gap-1.5 text-slate-500 shrink-0">
                  <Globe className="h-3.5 w-3.5" />
                  Website
                </span>
                <a
                  href={place.websiteURI}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 truncate font-medium text-teal-700 hover:underline"
                >
                  <span className="truncate">{place.websiteURI}</span>
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>
              </div>
            )}

            {place.googleMapsURI && (
              <div className="flex items-center justify-between py-2.5">
                <span className="text-slate-500">Google Maps Listing</span>
                <a
                  href={place.googleMapsURI}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-teal-700 hover:underline whitespace-nowrap"
                >
                  View on Google Maps
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}

            {place.weekdayDescriptions &&
              place.weekdayDescriptions.length > 0 && (
                <div className="py-3">
                  <div className="text-xs font-medium text-slate-500">
                    Opening Hours
                  </div>
                  <ul className="mt-1.5 space-y-1 text-xs text-slate-700">
                    {place.weekdayDescriptions.map((line, i) => (
                      <li key={i} className="tabular-nums">
                        {line}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
          </div>
        )}

        {place.reviews && place.reviews.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-xs font-semibold tracking-wide text-slate-500">
              Recent Reviews
            </h3>
            <div className="divide-y divide-slate-200 border-t border-slate-200">
              {place.reviews.map((rev, i) => (
                <div key={i} className="py-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    {rev.authorUri ? (
                      <a
                        href={rev.authorUri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-slate-900 underline-offset-2 hover:underline"
                      >
                        {rev.authorName ?? 'Google Maps Reviewer'}
                      </a>
                    ) : (
                      <span className="font-medium text-slate-900">
                        {rev.authorName ?? 'Google Maps Reviewer'}
                      </span>
                    )}
                    <span className="tabular-nums text-slate-500">
                      {rev.rating != null ? `${rev.rating.toFixed(1)} / 5` : ''}
                      {rev.relativePublishTimeDescription
                        ? ` · ${rev.relativePublishTimeDescription}`
                        : ''}
                    </span>
                  </div>
                  {rev.text && (
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {rev.text}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-600">
          <div className="flex items-center gap-1.5 font-medium text-slate-800">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-700" />
            Strict Field Mask &amp; Attribution
          </div>
          <p className="mt-1 font-mono text-[10px] text-slate-500 break-all">
            Place ID: {place.id}
          </p>
          <p className="mt-1 font-mono text-[10px] text-slate-500">
            Loaded fields: {place.fieldsLoaded.join(', ')}
          </p>
          {place.attributions && place.attributions.length > 0 && (
            <p className="mt-1 text-slate-600">
              Data attributions:{' '}
              {place.attributions.map((a, idx) => (
                <span key={idx}>
                  {idx > 0 && ', '}
                  {a.providerURI ? (
                    <a
                      href={a.providerURI}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline"
                    >
                      {a.provider}
                    </a>
                  ) : (
                    a.provider
                  )}
                </span>
              ))}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function formatBusinessStatus(status: string): string {
  switch (status) {
    case 'OPERATIONAL':
      return 'Operational';
    case 'CLOSED_TEMPORARILY':
      return 'Temporarily closed';
    case 'CLOSED_PERMANENTLY':
      return 'Permanently closed';
    default:
      return status.toLowerCase().replace(/_/g, ' ');
  }
}
