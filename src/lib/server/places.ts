/**
 * Free place data used by the trip assistant.
 *
 * The Google Maps grounding tool needs a billing account, so this module leans
 * on free, no-key sources instead:
 *  - Wikivoyage for city guides
 *  - Wikipedia geosearch for real landmarks near a coordinate
 *  - Photon (the same geocoder the app already uses) for coordinates and areas
 */

const USER_AGENT =
  "TripSplit/1.0 (group trip planner; https://github.com/Alankrit404/tripsplit)";

const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const cache = new Map<string, { at: number; value: unknown }>();

function readCache<T>(key: string): T | null {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return hit.value as T;
}

function writeCache(key: string, value: unknown): void {
  if (cache.size > 150) cache.clear();
  cache.set(key, { at: Date.now(), value });
}

async function getJson<T>(url: string, timeoutMs = 6000): Promise<T | null> {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

function trimText(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const stop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  return stop > max * 0.5 ? cut.slice(0, stop + 1) : `${cut.trimEnd()}…`;
}

const SECTION_PRIORITY: Record<string, number> = {
  understand: 0,
  see: 1,
  do: 2,
  eat: 3,
  drink: 4,
  "get around": 5,
  stay: 6,
  sleep: 7,
  "stay safe": 8,
  "go next": 9,
};

function sectionRank(heading: string): number {
  const key = heading.toLowerCase().replace(/\s+/g, " ").trim();
  return SECTION_PRIORITY[key] ?? 50;
}

/** Keep the useful Wikivoyage sections when a guide is long. */
function condenseGuide(text: string, budget = 9000): string {
  const clean = text.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim();
  if (clean.length <= budget) return clean;

  const parts = clean.split(/^==\s*([^=\n]+?)\s*==$/gm);
  const intro = (parts[0] ?? "").trim().slice(0, 1200);
  const sections: { heading: string; body: string }[] = [];
  for (let index = 1; index < parts.length; index += 2) {
    sections.push({
      heading: (parts[index] ?? "").trim(),
      body: (parts[index + 1] ?? "").trim(),
    });
  }
  sections.sort((a, b) => sectionRank(a.heading) - sectionRank(b.heading));

  let out = intro;
  for (const section of sections) {
    const chunk = `\n\n== ${section.heading} ==\n${section.body}`;
    const room = budget - out.length;
    if (room < 400) break;
    out += chunk.length <= room ? chunk : chunk.slice(0, room);
  }
  return out.trim();
}

export type CityGuide = {
  city: string;
  source: "Wikivoyage";
  guide: string;
};

export async function getCityGuide(city: string): Promise<CityGuide | null> {
  const clean = city.trim();
  if (!clean) return null;
  const key = `guide:${clean.toLowerCase()}`;
  const cached = readCache<CityGuide>(key);
  if (cached) return cached;

  const search = await getJson<{
    query?: { pages?: { title: string; extract?: string }[] };
  }>(
    `https://en.wikivoyage.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(clean)}&gsrlimit=1&prop=extracts&explaintext=1&redirects=1&format=json&formatversion=2`,
    8000,
  );
  const page = search?.query?.pages?.[0];
  if (!page?.extract) return null;

  const guide: CityGuide = {
    city: page.title,
    source: "Wikivoyage",
    guide: condenseGuide(page.extract, 5000),
  };
  writeCache(key, guide);
  return guide;
}

export type NearbyPlace = {
  name: string;
  lat: number;
  lng: number;
  distanceM: number;
  summary: string;
};

export type NearbyResult = {
  area: string | null;
  source: "Wikipedia";
  places: NearbyPlace[];
};

export async function findNearbyPlaces(input: {
  lat: number;
  lng: number;
  radiusKm?: number;
  limit?: number;
}): Promise<NearbyResult> {
  const radiusM = Math.min(Math.max(Math.round((input.radiusKm ?? 4) * 1000), 500), 12_000);
  const limit = Math.min(Math.max(input.limit ?? 8, 3), 12);
  const key = `nearby:${input.lat.toFixed(3)}:${input.lng.toFixed(3)}:${radiusM}:${limit}`;
  const cached = readCache<NearbyResult>(key);
  if (cached) return cached;

  const geo = await getJson<{
    query?: {
      geosearch?: { title: string; lat: number; lon: number; dist: number }[];
    };
  }>(
    `https://en.wikipedia.org/w/api.php?action=query&list=geosearch&gscoord=${input.lat}%7C${input.lng}&gsradius=${radiusM}&gslimit=${limit}&format=json&formatversion=2`,
  );
  const hits = geo?.query?.geosearch ?? [];
  if (hits.length === 0) {
    const empty: NearbyResult = { area: null, source: "Wikipedia", places: [] };
    writeCache(key, empty);
    return empty;
  }

  const titles = hits.slice(0, Math.min(limit, 6)).map((hit) => hit.title);
  const extracts = await getJson<{
    query?: { pages?: { title: string; extract?: string }[] };
  }>(
    `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&redirects=1&titles=${encodeURIComponent(titles.join("|"))}&format=json&formatversion=2`,
  );
  const summaryByTitle = new Map<string, string>();
  for (const page of extracts?.query?.pages ?? []) {
    summaryByTitle.set(page.title, page.extract ?? "");
  }

  const result: NearbyResult = {
    area: await reverseArea(input.lat, input.lng),
    source: "Wikipedia",
    places: hits.map((hit) => ({
      name: hit.title,
      lat: hit.lat,
      lng: hit.lon,
      distanceM: Math.round(hit.dist),
      summary: trimText(summaryByTitle.get(hit.title) ?? "", 320),
    })),
  };
  writeCache(key, result);
  return result;
}

type PhotonResponse = {
  features?: {
    geometry?: { coordinates?: number[] };
    properties?: Record<string, string>;
  }[];
};

function photonLabel(properties: Record<string, string> | undefined, fallback: string): string {
  if (!properties) return fallback;
  return (
    [properties.name, properties.street, properties.city, properties.state, properties.country]
      .filter(Boolean)
      .join(", ") || fallback
  );
}

export async function reverseArea(lat: number, lng: number): Promise<string | null> {
  const key = `area:${lat.toFixed(3)}:${lng.toFixed(3)}`;
  const cached = readCache<string | null>(key);
  if (cached !== null) return cached;

  const payload = await getJson<PhotonResponse>(
    `https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}&limit=1&lang=en`,
    4500,
  );
  const properties = payload?.features?.[0]?.properties;
  if (!properties) return null;

  const area =
    [properties.city, properties.state, properties.country].filter(Boolean).join(", ") ||
    properties.name ||
    null;
  writeCache(key, area);
  return area;
}

export type GeocodedPlace = {
  lat: number;
  lng: number;
  label: string;
};

export async function geocodePlace(query: string): Promise<GeocodedPlace | null> {
  const clean = query.trim();
  if (clean.length < 2) return null;
  const key = `geo:${clean.toLowerCase()}`;
  const cached = readCache<GeocodedPlace | null>(key);
  if (cached !== null) return cached;

  const payload = await getJson<PhotonResponse>(
    `https://photon.komoot.io/api/?q=${encodeURIComponent(clean)}&limit=1&lang=en`,
    4500,
  );
  const feature = payload?.features?.[0];
  const coordinates = feature?.geometry?.coordinates;
  if (!coordinates || coordinates.length < 2) return null;

  const [lng, lat] = coordinates;
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;

  const result: GeocodedPlace = {
    lat,
    lng,
    label: photonLabel(feature?.properties, clean),
  };
  writeCache(key, result);
  return result;
}
