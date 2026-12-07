import { handle, json } from "@/lib/api";

export const dynamic = "force-dynamic";

type GeoResult = {
  name: string;
  label: string;
  lat: number;
  lng: number;
};

const cache = new Map<string, GeoResult[]>();

export async function GET(request: Request) {
  return handle(async () => {
    const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
    if (query.length < 2) return json({ results: [] });

    const key = query.toLowerCase();
    const cached = cache.get(key);
    if (cached) return json({ results: cached });

    try {
      const response = await fetch(
        `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=5&lang=en`,
        {
          signal: AbortSignal.timeout(4000),
          headers: { "User-Agent": "TripSplit/1.0 (group trip planner)" },
        },
      );
      if (!response.ok) return json({ results: [] });

      const payload = (await response.json()) as {
        features?: {
          geometry?: { coordinates?: number[] };
          properties?: Record<string, string>;
        }[];
      };

      const results: GeoResult[] = (payload.features ?? [])
        .filter((feature) => feature.geometry?.coordinates?.length === 2)
        .map((feature) => {
          const properties = feature.properties ?? {};
          const name = properties.name ?? query;
          const label = [
            properties.name,
            properties.city,
            properties.state,
            properties.country,
          ]
            .filter(Boolean)
            .join(", ");
          return {
            name,
            label: label || name,
            lat: feature.geometry!.coordinates![1],
            lng: feature.geometry!.coordinates![0],
          };
        });

      cache.set(key, results);
      if (cache.size > 200) {
        const first = cache.keys().next().value;
        if (first) cache.delete(first);
      }

      return json({ results });
    } catch {
      return json({ results: [] });
    }
  });
}
