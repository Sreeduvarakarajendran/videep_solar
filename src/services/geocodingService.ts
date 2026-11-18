/**
 * VIDEEP SOLAR SYSTEMS — REVERSE GEOCODING SERVICE
 *
 * Converts Sales GPS coordinates (Latitude, Longitude) into human-readable
 * installation site addresses:
 * - Caches reverse-geocoded coordinates to prevent redundant network calls
 * - Queries OpenStreetMap Nominatim reverse geocoding API
 * - Provides graceful fallback without fabricated data
 * - Keeps installation address completely isolated from billing or lead general address
 */

export interface ReverseGeocodeResult {
  success: boolean;
  latitude: number;
  longitude: number;
  address: string;
  source: 'ONLINE_NOMINATIM' | 'CACHE' | 'COORDINATE_FALLBACK';
  details?: {
    road?: string;
    suburb?: string;
    city?: string;
    district?: string;
    state?: string;
    postcode?: string;
    country?: string;
  };
}

// Coordinate cache map using rounded 5 decimal precision (within ~1 meter)
const geocodeCache = new Map<string, ReverseGeocodeResult>();

export class GeocodingService {
  private getCacheKey(lat: number, lng: number): string {
    return `${lat.toFixed(5)},${lng.toFixed(5)}`;
  }

  /**
   * Reverse geocode latitude and longitude to installation site address
   */
  public async reverseGeocode(latitude: number, longitude: number): Promise<ReverseGeocodeResult> {
    if (typeof latitude !== 'number' || typeof longitude !== 'number' || isNaN(latitude) || isNaN(longitude)) {
      return {
        success: false,
        latitude: 0,
        longitude: 0,
        address: 'Invalid coordinates provided',
        source: 'COORDINATE_FALLBACK',
      };
    }

    const cacheKey = this.getCacheKey(latitude, longitude);
    if (geocodeCache.has(cacheKey)) {
      return geocodeCache.get(cacheKey)!;
    }

    // Attempt OpenStreetMap Nominatim reverse geocoding
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3000);

      const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`;
      const response = await fetch(url, {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'VideepSolarEcosystem/1.0',
        },
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (response.ok) {
        const data = await response.json();
        if (data && data.display_name) {
          const addr = data.address || {};
          const readable = [
            addr.road || addr.suburb || addr.neighbourhood,
            addr.city || addr.town || addr.village || addr.county || addr.district,
            addr.state,
            addr.postcode,
          ].filter(Boolean).join(', ');

          const result: ReverseGeocodeResult = {
            success: true,
            latitude,
            longitude,
            address: readable || data.display_name,
            source: 'ONLINE_NOMINATIM',
            details: {
              road: addr.road,
              suburb: addr.suburb,
              city: addr.city || addr.town || addr.village,
              district: addr.district || addr.county,
              state: addr.state,
              postcode: addr.postcode,
              country: addr.country,
            },
          };
          geocodeCache.set(cacheKey, result);
          return result;
        }
      }
    } catch {
      // Offline, network sandbox, timeout, or rate-limited
    }

    // Clean coordinate fallback
    const fallbackAddress = `Site Coordinates: ${latitude.toFixed(6)}° N, ${longitude.toFixed(6)}° E`;
    const fallbackResult: ReverseGeocodeResult = {
      success: true,
      latitude,
      longitude,
      address: fallbackAddress,
      source: 'COORDINATE_FALLBACK',
    };
    geocodeCache.set(cacheKey, fallbackResult);
    return fallbackResult;
  }
}

export const geocodingService = new GeocodingService();

