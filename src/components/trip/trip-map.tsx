"use client";

import { useEffect, useRef } from "react";
import { MapPin } from "lucide-react";
import type { StateStop } from "@/lib/types";
import { cn } from "@/lib/utils";

export function TripMap({
  stops,
  className,
  height = 260,
  interactive = true,
}: {
  stops: StateStop[];
  className?: string;
  height?: number;
  interactive?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const points = stops.filter(
    (stop) => typeof stop.lat === "number" && typeof stop.lng === "number",
  );

  useEffect(() => {
    if (points.length === 0) return;
    let map: import("leaflet").Map | null = null;
    let cancelled = false;

    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !containerRef.current) return;

      map = L.map(containerRef.current, {
        scrollWheelZoom: false,
        dragging: interactive,
        zoomControl: interactive,
        attributionControl: true,
        doubleClickZoom: interactive,
        touchZoom: interactive,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      const latlngs: [number, number][] = points.map((stop) => [stop.lat!, stop.lng!]);

      if (latlngs.length > 1) {
        L.polyline(latlngs, {
          color: "#0f766e",
          weight: 3,
          opacity: 0.55,
          dashArray: "6 8",
          lineCap: "round",
        }).addTo(map);
      }

      points.forEach((stop, index) => {
        const icon = L.divIcon({
          className: "tripsplit-map-marker",
          html: `<div style="display:grid;place-items:center;width:26px;height:26px;border-radius:9999px;background:${
            index === 0 ? "#0f766e" : index === points.length - 1 ? "#ef6a5f" : "#ffffff"
          };color:${index === 0 || index === points.length - 1 ? "#ffffff" : "#0f766e"};border:2px solid ${
            index === 0 ? "#0f766e" : index === points.length - 1 ? "#ef6a5f" : "#0f766e"
          };box-shadow:0 2px 6px rgba(20,35,31,.25);font:600 11px/1 system-ui,sans-serif">${index + 1}</div>`,
          iconSize: [26, 26],
          iconAnchor: [13, 13],
        });
        L.marker([stop.lat!, stop.lng!], { icon, title: stop.name })
          .addTo(map!)
          .bindTooltip(stop.name, { direction: "top", offset: [0, -12] });
      });

      if (latlngs.length === 1) {
        map.setView(latlngs[0], 10);
      } else {
        map.fitBounds(L.latLngBounds(latlngs), { padding: [34, 34] });
      }

      setTimeout(() => map?.invalidateSize(), 120);
    })();

    return () => {
      cancelled = true;
      map?.remove();
      map = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(points.map((stop) => [stop.lat, stop.lng, stop.name])), interactive]);

  if (points.length === 0) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-sand/70 text-center",
          className,
        )}
        style={{ height }}
      >
        <MapPin className="size-6 text-ink-soft/50" />
        <p className="mt-2 text-xs font-medium text-ink-soft">No map coordinates yet</p>
        <p className="mt-0.5 max-w-48 text-[11px] text-ink-soft/70">
          Add stops with a location to see the route.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={cn("z-0 overflow-hidden rounded-2xl border border-line bg-sand", className)}
      style={{ height }}
      aria-label="Trip route map"
    />
  );
}
