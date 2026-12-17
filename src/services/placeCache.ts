/**
 * Compliance-enforced persistence layer for Google Maps Platform Place IDs and coordinates.
 *
 * Rules enforced:
 * 1. Place IDs may be stored indefinitely.
 * 2. Latitude/longitude coordinates may be cached for at most 30 consecutive calendar days.
 * 3. Place attributes (displayName, formattedAddress, rating, photos, reviews, hours, etc.),
 *    map tiles, and static images are NEVER persisted here.
 */

const STORAGE_KEY = 'daanbantayan_atlas_place_bookmarks_v1';
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export interface SavedPlaceRecord {
  placeId: string;
  savedAt: number;
  cachedLocation?: {
    lat: number;
    lng: number;
    cachedAt: number;
  };
  userNote?: string;
}

function isCoordFresh(cachedAt: number, now = Date.now()): boolean {
  return now - cachedAt < THIRTY_DAYS_MS;
}

function sanitizeRecord(raw: unknown, now = Date.now()): SavedPlaceRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;
  if (typeof candidate.placeId !== 'string' || !candidate.placeId.trim()) {
    return null;
  }

  const savedAt = typeof candidate.savedAt === 'number' ? candidate.savedAt : now;
  const userNote = typeof candidate.userNote === 'string' ? candidate.userNote : undefined;

  let cachedLocation: SavedPlaceRecord['cachedLocation'];
  if (candidate.cachedLocation && typeof candidate.cachedLocation === 'object') {
    const loc = candidate.cachedLocation as Record<string, unknown>;
    if (
      typeof loc.lat === 'number' &&
      typeof loc.lng === 'number' &&
      typeof loc.cachedAt === 'number' &&
      isCoordFresh(loc.cachedAt, now)
    ) {
      cachedLocation = {
        lat: loc.lat,
        lng: loc.lng,
        cachedAt: loc.cachedAt,
      };
    }
  }

  return {
    placeId: candidate.placeId,
    savedAt,
    ...(cachedLocation ? { cachedLocation } : {}),
    ...(userNote ? { userNote } : {}),
  };
}

export function getSavedPlaceRecords(): SavedPlaceRecord[] {
  try {
    const rawJson = window.localStorage.getItem(STORAGE_KEY);
    if (!rawJson) return [];
    const parsed = JSON.parse(rawJson);
    if (!Array.isArray(parsed)) return [];

    const now = Date.now();
    let mutated = false;
    const cleaned: SavedPlaceRecord[] = [];

    for (const item of parsed) {
      const sanitized = sanitizeRecord(item, now);
      if (sanitized) {
        if ((item as SavedPlaceRecord).cachedLocation && !sanitized.cachedLocation) {
          mutated = true;
        }
        cleaned.push(sanitized);
      } else {
        mutated = true;
      }
    }

    if (mutated) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch {
    return [];
  }
}

export function savePlaceBookmark(
  placeId: string,
  location?: { lat: number; lng: number } | null,
  userNote?: string
): SavedPlaceRecord[] {
  const existing = getSavedPlaceRecords();
  const now = Date.now();
  const idx = existing.findIndex((r) => r.placeId === placeId);

  const nextRecord: SavedPlaceRecord = {
    placeId,
    savedAt: idx >= 0 ? existing[idx].savedAt : now,
    ...(location
      ? {
          cachedLocation: {
            lat: location.lat,
            lng: location.lng,
            cachedAt: now,
          },
        }
      : idx >= 0 && existing[idx].cachedLocation
        ? { cachedLocation: existing[idx].cachedLocation }
        : {}),
    ...(userNote !== undefined
      ? { userNote }
      : idx >= 0 && existing[idx].userNote
        ? { userNote: existing[idx].userNote }
        : {}),
  };

  const updated =
    idx >= 0
      ? existing.map((r, i) => (i === idx ? nextRecord : r))
      : [nextRecord, ...existing];

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export function removePlaceBookmark(placeId: string): SavedPlaceRecord[] {
  const updated = getSavedPlaceRecords().filter((r) => r.placeId !== placeId);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export function clearAllCachedCoordinates(): SavedPlaceRecord[] {
  const updated = getSavedPlaceRecords().map(({ placeId, savedAt, userNote }) => ({
    placeId,
    savedAt,
    ...(userNote ? { userNote } : {}),
  }));
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export function getRemainingCoordTtlLabel(cachedAt: number): string {
  const remainingMs = THIRTY_DAYS_MS - (Date.now() - cachedAt);
  if (remainingMs <= 0) return 'Expired';
  const days = Math.floor(remainingMs / (24 * 60 * 60 * 1000));
  const hours = Math.floor((remainingMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  return `${days}d ${hours}h left`;
}
