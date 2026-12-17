import { useEffect, useRef, useState } from 'react';
import { importLibrary } from '@googlemaps/js-api-loader';
import {
  DAANBANTAYAN_BIAS_CIRCLE,
  DAANBANTAYAN_STRICT_BOUNDS,
} from '../data/daanbantayanDirectory';
import {
  AUTOCOMPLETE_FIELD_MASK,
  checkAndNotifyQuotaError,
  DiscoveredPlace,
  ensureMapsConfigured,
  GMP_ATTRIBUTION_ID,
  mapPlaceToDiscoveredPlace,
} from '../services/mapsService';

interface PlaceAutocompleteBoxProps {
  biasMode: 'biased' | 'strict';
  onPlaceSelected: (place: DiscoveredPlace) => void;
  onError: (message: string) => void;
}

interface PlaceSelectEvent extends Event {
  placePrediction?: google.maps.places.PlacePrediction;
}

export function PlaceAutocompleteBox({
  biasMode,
  onPlaceSelected,
  onError,
}: PlaceAutocompleteBoxProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const autocompleteElRef = useRef<google.maps.places.PlaceAutocompleteElement | null>(null);
  const onSelectRef = useRef(onPlaceSelected);
  const onErrorRef = useRef(onError);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    onSelectRef.current = onPlaceSelected;
  }, [onPlaceSelected]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  // Mount PlaceAutocompleteElement imperatively via useRef + useEffect (prevents JSX prop stringification)
  useEffect(() => {
    let active = true;
    const container = hostRef.current;
    if (!container) return;

    async function mountWidget() {
      try {
        ensureMapsConfigured();
        const { PlaceAutocompleteElement } = (await importLibrary(
          'places'
        )) as google.maps.PlacesLibrary;

        if (!active || !container) return;

        container.replaceChildren();
        const autocompleteEl = new PlaceAutocompleteElement({
          includedRegionCodes: ['ph'],
        });

        autocompleteEl.setAttribute(
          'internal-usage-attribution-ids',
          GMP_ATTRIBUTION_ID
        );
        autocompleteEl.setAttribute(
          'placeholder',
          'Search Malapascua, resorts, dive shops, ports...'
        );
        autocompleteEl.id = 'daanbantayan-place-autocomplete';

        // Configure initial location bias/restriction
        applyBiasProperties(autocompleteEl, biasMode);

        autocompleteEl.addEventListener('gmp-select', async (rawEvent: Event) => {
          const event = rawEvent as PlaceSelectEvent;
          if (!event.placePrediction) return;
          try {
            const place = event.placePrediction.toPlace();
            await place.fetchFields({
              fields: [...AUTOCOMPLETE_FIELD_MASK],
            });
            const mapped = mapPlaceToDiscoveredPlace(
              place,
              [...AUTOCOMPLETE_FIELD_MASK],
              false
            );
            if (mapped) {
              onSelectRef.current(mapped);
            } else {
              onErrorRef.current('Selected place did not return map coordinates.');
            }
          } catch (err) {
            checkAndNotifyQuotaError(err);
            onErrorRef.current(
              err instanceof Error
                ? err.message
                : 'Unable to retrieve details for the selected place.'
            );
          }
        });

        autocompleteEl.addEventListener('gmp-error', () => {
          onErrorRef.current('Autocomplete service encountered an issue. Please try again.');
        });

        container.appendChild(autocompleteEl);
        autocompleteElRef.current = autocompleteEl;
        setReady(true);
      } catch (err) {
        checkAndNotifyQuotaError(err);
        if (active) {
          onErrorRef.current('Unable to load Places Autocomplete widget.');
        }
      }
    }

    void mountWidget();

    return () => {
      active = false;
      if (autocompleteElRef.current) {
        autocompleteElRef.current.remove();
        autocompleteElRef.current = null;
      }
    };
    // Mount once; biasMode updates are applied in the effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update locationBias vs locationRestriction imperatively when biasMode changes
  useEffect(() => {
    if (!autocompleteElRef.current) return;
    applyBiasProperties(autocompleteElRef.current, biasMode);
  }, [biasMode]);

  return (
    <div className="relative">
      <div
        ref={hostRef}
        className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-600/20"
      />
      {!ready && (
        <div className="pointer-events-none absolute inset-0 flex items-center px-3 text-sm text-slate-400">
          Loading Daanbantayan autocomplete...
        </div>
      )}
    </div>
  );
}

function applyBiasProperties(
  el: google.maps.places.PlaceAutocompleteElement,
  biasMode: 'biased' | 'strict'
) {
  if (biasMode === 'strict') {
    el.locationBias = null;
    el.locationRestriction = DAANBANTAYAN_STRICT_BOUNDS;
  } else {
    el.locationRestriction = null;
    el.locationBias = DAANBANTAYAN_BIAS_CIRCLE;
  }
}
