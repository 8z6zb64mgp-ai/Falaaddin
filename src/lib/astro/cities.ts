// Curated coordinates for major Turkish and international cities so real
// astronomical birth charts can be calculated offline without paid geocoding APIs.

export interface CityCoord {
  city: string;
  country: string;
  lat: number;
  lon: number;
  /** Standard UTC offset in hours (e.g. +3 for Türkiye). */
  tz: number;
}

export const CITY_COORDS: readonly CityCoord[] = [
  // Türkiye (major cities & provinces)
  { city: "İstanbul", country: "Türkiye", lat: 41.0082, lon: 28.9784, tz: 3 },
  { city: "Ankara", country: "Türkiye", lat: 39.9334, lon: 32.8597, tz: 3 },
  { city: "İzmir", country: "Türkiye", lat: 38.4237, lon: 27.1428, tz: 3 },
  { city: "Bursa", country: "Türkiye", lat: 40.1885, lon: 29.061, tz: 3 },
  { city: "Antalya", country: "Türkiye", lat: 36.8969, lon: 30.7133, tz: 3 },
  { city: "Adana", country: "Türkiye", lat: 37.0, lon: 35.3213, tz: 3 },
  { city: "Konya", country: "Türkiye", lat: 37.8746, lon: 32.4932, tz: 3 },
  { city: "Gaziantep", country: "Türkiye", lat: 37.0662, lon: 37.3833, tz: 3 },
  { city: "Şanlıurfa", country: "Türkiye", lat: 37.1674, lon: 38.7955, tz: 3 },
  { city: "Mersin", country: "Türkiye", lat: 36.8121, lon: 34.6415, tz: 3 },
  { city: "Kayseri", country: "Türkiye", lat: 38.7312, lon: 35.4787, tz: 3 },
  { city: "Eskişehir", country: "Türkiye", lat: 39.7767, lon: 30.5206, tz: 3 },
  { city: "Diyarbakır", country: "Türkiye", lat: 37.9144, lon: 40.2306, tz: 3 },
  { city: "Samsun", country: "Türkiye", lat: 41.2867, lon: 36.33, tz: 3 },
  { city: "Denizli", country: "Türkiye", lat: 37.7765, lon: 29.0864, tz: 3 },
  { city: "Trabzon", country: "Türkiye", lat: 41.0027, lon: 39.7168, tz: 3 },
  { city: "Erzurum", country: "Türkiye", lat: 39.9055, lon: 41.2658, tz: 3 },
  { city: "Malatya", country: "Türkiye", lat: 38.3552, lon: 38.3095, tz: 3 },
  { city: "Van", country: "Türkiye", lat: 38.4891, lon: 43.4089, tz: 3 },
  { city: "Kocaeli", country: "Türkiye", lat: 40.8533, lon: 29.8815, tz: 3 },
  { city: "Balıkesir", country: "Türkiye", lat: 39.6484, lon: 27.8826, tz: 3 },
  { city: "Manisa", country: "Türkiye", lat: 38.6191, lon: 27.4289, tz: 3 },
  { city: "Aydın", country: "Türkiye", lat: 37.856, lon: 27.8416, tz: 3 },
  { city: "Muğla", country: "Türkiye", lat: 37.2153, lon: 28.3636, tz: 3 },
  { city: "Hatay", country: "Türkiye", lat: 36.2023, lon: 36.1613, tz: 3 },
  { city: "Tekirdağ", country: "Türkiye", lat: 40.9781, lon: 27.5117, tz: 3 },
  { city: "Sakarya", country: "Türkiye", lat: 40.7569, lon: 30.3783, tz: 3 },
  { city: "Çanakkale", country: "Türkiye", lat: 40.1553, lon: 26.4142, tz: 3 },
  { city: "Edirne", country: "Türkiye", lat: 41.6772, lon: 26.5557, tz: 3 },
  { city: "Sivas", country: "Türkiye", lat: 39.7477, lon: 37.0179, tz: 3 },
  { city: "Kahramanmaraş", country: "Türkiye", lat: 37.5753, lon: 36.9228, tz: 3 },
  { city: "Afyonkarahisar", country: "Türkiye", lat: 38.7507, lon: 30.5567, tz: 3 },
  { city: "Isparta", country: "Türkiye", lat: 37.7648, lon: 30.5566, tz: 3 },
  { city: "Ordu", country: "Türkiye", lat: 40.9839, lon: 37.8764, tz: 3 },
  { city: "Rize", country: "Türkiye", lat: 41.0201, lon: 40.5234, tz: 3 },
  { city: "Bodrum", country: "Türkiye", lat: 37.0344, lon: 27.4305, tz: 3 },
  { city: "Alanya", country: "Türkiye", lat: 36.5444, lon: 31.9954, tz: 3 },
  { city: "Bolu", country: "Türkiye", lat: 40.735, lon: 31.6061, tz: 3 },
  { city: "Nevşehir", country: "Türkiye", lat: 38.6244, lon: 34.7239, tz: 3 },
  { city: "Mardin", country: "Türkiye", lat: 37.3129, lon: 40.734, tz: 3 },
  { city: "Elazığ", country: "Türkiye", lat: 38.681, lon: 39.2264, tz: 3 },
  // Europe & UK
  { city: "London", country: "United Kingdom", lat: 51.5074, lon: -0.1278, tz: 0 },
  { city: "Berlin", country: "Germany", lat: 52.52, lon: 13.405, tz: 1 },
  { city: "Munich", country: "Germany", lat: 48.1351, lon: 11.582, tz: 1 },
  { city: "Paris", country: "France", lat: 48.8566, lon: 2.3522, tz: 1 },
  { city: "Amsterdam", country: "Netherlands", lat: 52.3676, lon: 4.9041, tz: 1 },
  { city: "Vienna", country: "Austria", lat: 48.2082, lon: 16.3738, tz: 1 },
  { city: "Zurich", country: "Switzerland", lat: 47.3769, lon: 8.5417, tz: 1 },
  { city: "Rome", country: "Italy", lat: 41.9028, lon: 12.4964, tz: 1 },
  { city: "Milan", country: "Italy", lat: 45.4642, lon: 9.19, tz: 1 },
  { city: "Madrid", country: "Spain", lat: 40.4168, lon: -3.7038, tz: 1 },
  { city: "Barcelona", country: "Spain", lat: 41.3874, lon: 2.1686, tz: 1 },
  { city: "Athens", country: "Greece", lat: 37.9838, lon: 23.7275, tz: 2 },
  { city: "Lefkoşa", country: "Cyprus", lat: 35.1856, lon: 33.3823, tz: 2 },
  { city: "Stockholm", country: "Sweden", lat: 59.3293, lon: 18.0686, tz: 1 },
  { city: "Brussels", country: "Belgium", lat: 50.8503, lon: 4.3517, tz: 1 },
  { city: "Prague", country: "Czechia", lat: 50.0755, lon: 14.4378, tz: 1 },
  { city: "Warsaw", country: "Poland", lat: 52.2297, lon: 21.0122, tz: 1 },
  { city: "Bucharest", country: "Romania", lat: 44.4268, lon: 26.1025, tz: 2 },
  { city: "Sofia", country: "Bulgaria", lat: 42.6977, lon: 23.3219, tz: 2 },
  { city: "Moscow", country: "Russia", lat: 55.7558, lon: 37.6173, tz: 3 },
  // Caucasus, Middle East, Asia
  { city: "Baku", country: "Azerbaijan", lat: 40.4093, lon: 49.8671, tz: 4 },
  { city: "Tbilisi", country: "Georgia", lat: 41.7151, lon: 44.8271, tz: 4 },
  { city: "Dubai", country: "UAE", lat: 25.2048, lon: 55.2708, tz: 4 },
  { city: "Cairo", country: "Egypt", lat: 30.0444, lon: 31.2357, tz: 2 },
  { city: "Tokyo", country: "Japan", lat: 35.6762, lon: 139.6503, tz: 9 },
  { city: "Seoul", country: "South Korea", lat: 37.5665, lon: 126.978, tz: 9 },
  { city: "Singapore", country: "Singapore", lat: 1.3521, lon: 103.8198, tz: 8 },
  // Americas & Oceania
  { city: "New York", country: "United States", lat: 40.7128, lon: -74.006, tz: -5 },
  { city: "Los Angeles", country: "United States", lat: 34.0522, lon: -118.2437, tz: -8 },
  { city: "Chicago", country: "United States", lat: 41.8781, lon: -87.6298, tz: -6 },
  { city: "Miami", country: "United States", lat: 25.7617, lon: -80.1918, tz: -5 },
  { city: "San Francisco", country: "United States", lat: 37.7749, lon: -122.4194, tz: -8 },
  { city: "Toronto", country: "Canada", lat: 43.6532, lon: -79.3832, tz: -5 },
  { city: "São Paulo", country: "Brazil", lat: -23.5505, lon: -46.6333, tz: -3 },
  { city: "Sydney", country: "Australia", lat: -33.8688, lon: 151.2093, tz: 10 },
];

function fold(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i");
}

export function findCityCoord(city: string, country?: string): CityCoord | null {
  const c = fold(city);
  if (!c) return null;
  const exact = CITY_COORDS.find((item) => {
    const cityMatch = fold(item.city) === c;
    if (!cityMatch) return false;
    if (!country) return true;
    return fold(item.country) === fold(country);
  });
  if (exact) return exact;
  return CITY_COORDS.find((item) => fold(item.city) === c) ?? null;
}

export function searchCities(query: string, limit = 8): CityCoord[] {
  const q = fold(query);
  if (!q) return CITY_COORDS.slice(0, limit);
  return CITY_COORDS.filter((c) => fold(c.city).includes(q) || fold(c.country).includes(q)).slice(
    0,
    limit,
  );
}

const CITY_IANA_TZ: Record<string, string> = {
  turkiye: "Europe/Istanbul",
  turkey: "Europe/Istanbul",
  "united kingdom": "Europe/London",
  germany: "Europe/Berlin",
  france: "Europe/Paris",
  netherlands: "Europe/Amsterdam",
  austria: "Europe/Vienna",
  switzerland: "Europe/Zurich",
  italy: "Europe/Rome",
  spain: "Europe/Madrid",
  greece: "Europe/Athens",
  cyprus: "Asia/Nicosia",
  sweden: "Europe/Stockholm",
  belgium: "Europe/Brussels",
  czechia: "Europe/Prague",
  poland: "Europe/Warsaw",
  romania: "Europe/Bucharest",
  bulgaria: "Europe/Sofia",
  russia: "Europe/Moscow",
  azerbaijan: "Asia/Baku",
  georgia: "Asia/Tbilisi",
  uae: "Asia/Dubai",
  egypt: "Africa/Cairo",
  japan: "Asia/Tokyo",
  "south korea": "Asia/Seoul",
  singapore: "Asia/Singapore",
  canada: "America/Toronto",
  brazil: "America/Sao_Paulo",
  australia: "Australia/Sydney",
};

const US_CITY_IANA_TZ: Record<string, string> = {
  "new york": "America/New_York",
  miami: "America/New_York",
  chicago: "America/Chicago",
  "los angeles": "America/Los_Angeles",
  "san francisco": "America/Los_Angeles",
};

function resolveIanaTimeZone(city: string, country?: string): string | null {
  const c = fold(city);
  const co = fold(country ?? "");
  if (co === "united states" || US_CITY_IANA_TZ[c]) {
    return US_CITY_IANA_TZ[c] ?? null;
  }
  if (CITY_IANA_TZ[co]) return CITY_IANA_TZ[co];
  const found = findCityCoord(city, country);
  if (found) {
    const fco = fold(found.country);
    if (fco === "united states") return US_CITY_IANA_TZ[fold(found.city)] ?? null;
    return CITY_IANA_TZ[fco] ?? null;
  }
  return null;
}

function parseGmtOffsetHours(offsetLabel: string): number | null {
  if (offsetLabel === "GMT" || offsetLabel === "UTC") return 0;
  const m = /(?:GMT|UTC)([+-])(\d{1,2})(?::(\d{2}))?/.exec(offsetLabel);
  if (!m) return null;
  const sign = m[1] === "-" ? -1 : 1;
  const h = Number(m[2]);
  const min = Number(m[3] ?? "0");
  return sign * (h + min / 60);
}

/**
 * Computes the historical UTC offset (in hours) for a local birth date/time
 * using IANA timezone rules (handles Türkiye pre-2016 DST and EU/US DST).
 * Falls back to the provided standard offset when no IANA zone matches.
 */
export function resolveHistoricalOffsetHours(
  city: string,
  country: string | undefined,
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  fallbackTz: number,
): number {
  const tz = resolveIanaTimeZone(city, country);
  if (!tz) return fallbackTz;
  try {
    const approxUtc = new Date(
      Date.UTC(year, month - 1, day, hour, minute) - fallbackTz * 3_600_000,
    );
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      timeZoneName: "shortOffset",
    }).formatToParts(approxUtc);
    const label = parts.find((p) => p.type === "timeZoneName")?.value ?? "";
    const parsed = parseGmtOffsetHours(label);
    return parsed !== null && Number.isFinite(parsed) ? parsed : fallbackTz;
  } catch {
    return fallbackTz;
  }
}
