import { importLibrary, setOptions } from '@googlemaps/js-api-loader';
import {
  DAANBANTAYAN_BIAS_CIRCLE,
  DAANBANTAYAN_STRICT_BOUNDS,
} from '../data/daanbantayanDirectory';

export const GMP_ATTRIBUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';

/**
 * Strict field masking profiles to limit Places API (New) requests
 * to only the fields actually needed at each stage.
 */
export const DISCOVERY_FIELD_MASK = [
  'id',
  'displayName',
  'formattedAddress',
  'location',
  'primaryTypeDisplayName',
  'businessStatus',
  'googleMapsURI',
] as const;

export const AUTOCOMPLETE_FIELD_MASK = [
  'id',
  'displayName',
  'formattedAddress',
  'location',
  'viewport',
  'primaryTypeDisplayName',
  'businessStatus',
  'googleMapsURI',
] as const;

export const DETAIL_FIELD_MASK = [
  'id',
  'displayName',
  'formattedAddress',
  'location',
  'viewport',
  'primaryTypeDisplayName',
  'businessStatus',
  'rating',
  'userRatingCount',
  'regularOpeningHours',
  'nationalPhoneNumber',
  'websiteURI',
  'editorialSummary',
  'photos',
  'reviews',
  'googleMapsURI',
] as const;

export type DiscoveryCategory =
  | 'all-tourism'
  | 'food-dining'
  | 'stays-resorts'
  | 'attractions-nature'
  | 'ports-services';

export interface PlacePhotoPreview {
  uri: string;
  attributions: Array<{ displayName: string; uri: string }>;
}

export interface PlaceReviewPreview {
  rating?: number | null;
  text?: string | null;
  relativePublishTimeDescription?: string | null;
  authorName?: string | null;
  authorUri?: string | null;
}

export interface DiscoveredPlace {
  id: string;
  source: 'google-places';
  displayName: string;
  formattedAddress: string;
  location: { lat: number; lng: number };
  viewport?: google.maps.LatLngBounds | null;
  primaryTypeDisplayName?: string;
  businessStatus?: string;
  googleMapsURI?: string;
  rating?: number | null;
  userRatingCount?: number | null;
  weekdayDescriptions?: string[];
  nationalPhoneNumber?: string | null;
  websiteURI?: string | null;
  editorialSummary?: string | null;
  photos?: PlacePhotoPreview[];
  reviews?: PlaceReviewPreview[];
  attributions?: Array<{ provider: string; providerURI?: string | null }>;
  fieldsLoaded: string[];
  hasFullDetails: boolean;
  placeInstance: google.maps.places.Place;
}

let optionsConfigured = false;

export function getMapsApiKey(): string {
  return (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() ?? '';
}

export function ensureMapsConfigured(): void {
  if (optionsConfigured) return;
  const apiKey = getMapsApiKey();
  if (!apiKey) {
    throw new Error('Google Maps API key is not configured.');
  }
  setOptions({
    key: apiKey,
    v: 'weekly',
    language: 'en',
    region: 'PH',
  });
  optionsConfigured = true;
}

export function checkAndNotifyQuotaError(err: unknown): boolean {
  const text = err instanceof Error ? `${err.name} ${err.message}` : String(err);
  if (
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('OVER_QUERY_LIMIT') ||
    text.includes('QuotaExceededError') ||
    text.includes('OverQuotaMapError') ||
    text.includes('429')
  ) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    return true;
  }
  return false;
}

export async function loadCoreMapLibraries() {
  ensureMapsConfigured();
  const [mapsLib, markerLib, placesLib, coreLib] = await Promise.all([
    importLibrary('maps') as Promise<google.maps.MapsLibrary>,
    importLibrary('marker') as Promise<google.maps.MarkerLibrary>,
    importLibrary('places') as Promise<google.maps.PlacesLibrary>,
    importLibrary('core') as Promise<google.maps.CoreLibrary>,
  ]);
  return { mapsLib, markerLib, placesLib, coreLib };
}

function latLngToLiteral(
  loc: google.maps.LatLng | google.maps.LatLngLiteral | null | undefined
): { lat: number; lng: number } | null {
  if (!loc) return null;
  if (typeof (loc as google.maps.LatLng).lat === 'function') {
    const ll = loc as google.maps.LatLng;
    return { lat: ll.lat(), lng: ll.lng() };
  }
  const lit = loc as google.maps.LatLngLiteral;
  return { lat: lit.lat, lng: lit.lng };
}

export function isWithinDaanbantayanBounds(loc: { lat: number; lng: number }): boolean {
  return (
    loc.lat <= DAANBANTAYAN_STRICT_BOUNDS.north &&
    loc.lat >= DAANBANTAYAN_STRICT_BOUNDS.south &&
    loc.lng <= DAANBANTAYAN_STRICT_BOUNDS.east &&
    loc.lng >= DAANBANTAYAN_STRICT_BOUNDS.west
  );
}

export function mapPlaceToDiscoveredPlace(
  place: google.maps.places.Place,
  fieldsLoaded: string[],
  hasFullDetails: boolean
): DiscoveredPlace | null {
  const loc = latLngToLiteral(place.location);
  if (!place.id || !loc) return null;

  const photos: PlacePhotoPreview[] = [];
  if (place.photos && place.photos.length > 0) {
    for (const photo of place.photos.slice(0, 4)) {
      const uri = photo.getURI({ maxWidth: 640 });
      const attributions = (photo.authorAttributions ?? [])
        .filter((a) => a.displayName)
        .map((a) => ({
          displayName: a.displayName ?? 'Contributor',
          uri: a.uri ?? '',
        }));
      photos.push({ uri, attributions });
    }
  }

  const reviews: PlaceReviewPreview[] = [];
  if (place.reviews && place.reviews.length > 0) {
    for (const rev of place.reviews.slice(0, 4)) {
      reviews.push({
        rating: rev.rating,
        text: rev.text,
        relativePublishTimeDescription: rev.relativePublishTimeDescription,
        authorName: rev.authorAttribution?.displayName,
        authorUri: rev.authorAttribution?.uri,
      });
    }
  }

  const attributions = (place.attributions ?? []).map((a) => ({
    provider: a.provider ?? 'Google Maps',
    providerURI: a.providerURI,
  }));

  return {
    id: place.id,
    source: 'google-places',
    displayName: place.displayName ?? 'Unnamed Place',
    formattedAddress: place.formattedAddress ?? 'Daanbantayan, Cebu',
    location: loc,
    viewport: place.viewport ?? null,
    primaryTypeDisplayName: place.primaryTypeDisplayName ?? undefined,
    businessStatus: place.businessStatus ?? undefined,
    googleMapsURI: place.googleMapsURI ?? undefined,
    rating: place.rating ?? null,
    userRatingCount: place.userRatingCount ?? null,
    weekdayDescriptions: place.regularOpeningHours?.weekdayDescriptions ?? undefined,
    nationalPhoneNumber: place.nationalPhoneNumber ?? null,
    websiteURI: place.websiteURI ?? null,
    editorialSummary: place.editorialSummary ?? null,
    photos: photos.length > 0 ? photos : undefined,
    reviews: reviews.length > 0 ? reviews : undefined,
    attributions: attributions.length > 0 ? attributions : undefined,
    fieldsLoaded,
    hasFullDetails,
    placeInstance: place,
  };
}

const CATEGORY_TO_PRIMARY_TYPES: Record<DiscoveryCategory, string[]> = {
  'all-tourism': ['tourist_attraction', 'lodging', 'restaurant', 'cafe', 'park'],
  'food-dining': ['restaurant', 'cafe', 'bakery'],
  'stays-resorts': ['resort_hotel', 'hotel', 'lodging'],
  'attractions-nature': ['tourist_attraction', 'park', 'historical_landmark', 'church'],
  'ports-services': ['ferry_terminal', 'marina', 'bus_station', 'gas_station'],
};

export async function searchNearbyDaanbantayan(params: {
  center: { lat: number; lng: number };
  radiusMeters: number;
  category: DiscoveryCategory;
  maxResultCount?: number;
}): Promise<DiscoveredPlace[]> {
  try {
    ensureMapsConfigured();
    const { Place, SearchNearbyRankPreference } = (await importLibrary(
      'places'
    )) as google.maps.PlacesLibrary;

    const clampedRadius = Math.min(Math.max(params.radiusMeters, 500), 50000);
    const request = {
      fields: [...DISCOVERY_FIELD_MASK],
      locationRestriction: {
        center: params.center,
        radius: clampedRadius,
      },
      includedPrimaryTypes: CATEGORY_TO_PRIMARY_TYPES[params.category],
      maxResultCount: params.maxResultCount ?? 15,
      rankPreference: SearchNearbyRankPreference.POPULARITY,
      language: 'en',
      region: 'PH',
      internalUsageAttributionIds: [GMP_ATTRIBUTION_ID],
    } as google.maps.places.SearchNearbyRequest;

    const { places } = await Place.searchNearby(request);
    return places
      .map((p) => mapPlaceToDiscoveredPlace(p, [...DISCOVERY_FIELD_MASK], false))
      .filter((p): p is DiscoveredPlace => p !== null);
  } catch (err) {
    checkAndNotifyQuotaError(err);
    throw err;
  }
}

export async function searchTextDaanbantayan(params: {
  query: string;
  strictBounds: boolean;
}): Promise<DiscoveredPlace[]> {
  try {
    ensureMapsConfigured();
    const { Place } = (await importLibrary('places')) as google.maps.PlacesLibrary;

    const request = {
      textQuery: `${params.query} Daanbantayan Cebu`,
      fields: [...DISCOVERY_FIELD_MASK],
      ...(params.strictBounds
        ? { locationRestriction: DAANBANTAYAN_STRICT_BOUNDS }
        : { locationBias: DAANBANTAYAN_BIAS_CIRCLE }),
      maxResultCount: 12,
      language: 'en',
      region: 'PH',
      internalUsageAttributionIds: [GMP_ATTRIBUTION_ID],
    } as google.maps.places.SearchByTextRequest;

    const { places } = await Place.searchByText(request);
    return places
      .map((p) => mapPlaceToDiscoveredPlace(p, [...DISCOVERY_FIELD_MASK], false))
      .filter((p): p is DiscoveredPlace => p !== null);
  } catch (err) {
    checkAndNotifyQuotaError(err);
    throw err;
  }
}

export async function fetchFullPlaceDetails(
  placeOrId: google.maps.places.Place | string
): Promise<DiscoveredPlace> {
  try {
    ensureMapsConfigured();
    const { Place } = (await importLibrary('places')) as google.maps.PlacesLibrary;
    const place =
      typeof placeOrId === 'string'
        ? new Place({ id: placeOrId, requestedLanguage: 'en' })
        : placeOrId;

    await place.fetchFields({
      fields: [...DETAIL_FIELD_MASK],
    });

    const mapped = mapPlaceToDiscoveredPlace(place, [...DETAIL_FIELD_MASK], true);
    if (!mapped) {
      throw new Error('Selected place does not include geographic coordinates.');
    }
    return mapped;
  } catch (err) {
    checkAndNotifyQuotaError(err);
    throw err;
  }
}
