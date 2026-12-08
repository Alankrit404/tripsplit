<script lang="ts">
  import "leaflet/dist/leaflet.css";
  import { MapPin } from "@lucide/svelte";
  import { untrack } from "svelte";
  import type { StateStop } from "$lib/types";
  import { cn } from "$lib/utils";

  let {
    stops,
    class: className = "",
    height = 260,
    interactive = true,
  }: {
    stops: StateStop[];
    class?: string;
    height?: number;
    interactive?: boolean;
  } = $props();

  let container: HTMLDivElement | undefined = $state();
  let map: import("leaflet").Map | null = null;

  const points = $derived(
    stops.filter(
      (stop) => typeof stop.lat === "number" && typeof stop.lng === "number",
    ),
  );
  const mapKey = $derived(
    JSON.stringify(points.map((stop) => [stop.lat, stop.lng, stop.name])),
  );

  $effect(() => {
    void mapKey;
    void interactive;
    const host = container;
    if (!host) return;
    const pts = untrack(() => points);
    if (pts.length === 0) return;

    let cancelled = false;
    const current = host;

    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled) return;

      const instance = L.map(current, {
        scrollWheelZoom: false,
        dragging: interactive,
        zoomControl: interactive,
        attributionControl: true,
        doubleClickZoom: interactive,
        touchZoom: interactive,
      });
      map = instance;

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(instance);

      const latlngs: [number, number][] = pts.map((stop) => [stop.lat!, stop.lng!]);

      if (latlngs.length > 1) {
        L.polyline(latlngs, {
          color: "#0f766e",
          weight: 3,
          opacity: 0.55,
          dashArray: "6 8",
          lineCap: "round",
        }).addTo(instance);
      }

      pts.forEach((stop, index) => {
        const icon = L.divIcon({
          className: "tripsplit-map-marker",
          html: `<div style="display:grid;place-items:center;width:26px;height:26px;border-radius:9999px;background:${
            index === 0 ? "#0f766e" : index === pts.length - 1 ? "#ef6a5f" : "#ffffff"
          };color:${
            index === 0 || index === pts.length - 1 ? "#ffffff" : "#0f766e"
          };border:2px solid ${
            index === 0 ? "#0f766e" : index === pts.length - 1 ? "#ef6a5f" : "#0f766e"
          };box-shadow:0 2px 6px rgba(20,35,31,.25);font:600 11px/1 system-ui,sans-serif">${
            index + 1
          }</div>`,
          iconSize: [26, 26],
          iconAnchor: [13, 13],
        });
        L.marker([stop.lat!, stop.lng!], { icon, title: stop.name })
          .addTo(instance)
          .bindTooltip(stop.name, { direction: "top", offset: [0, -12] });
      });

      if (latlngs.length === 1) {
        instance.setView(latlngs[0], 10);
      } else {
        instance.fitBounds(L.latLngBounds(latlngs), { padding: [34, 34] });
      }

      setTimeout(() => instance.invalidateSize(), 120);
    })();

    return () => {
      cancelled = true;
      map?.remove();
      map = null;
    };
  });
</script>

{#if points.length === 0}
  <div
    class={cn(
      "flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-sand/70 text-center",
      className,
    )}
    style={`height:${height}px`}
  >
    <MapPin class="size-6 text-ink-soft/50" />
    <p class="mt-2 text-xs font-medium text-ink-soft">No map coordinates yet</p>
    <p class="mt-0.5 max-w-48 text-[11px] text-ink-soft/70">
      Add stops with a location to see the route.
    </p>
  </div>
{:else}
  <div
    bind:this={container}
    class={cn("z-0 overflow-hidden rounded-2xl border border-line bg-sand", className)}
    style={`height:${height}px`}
    aria-label="Trip route map"
  ></div>
{/if}
