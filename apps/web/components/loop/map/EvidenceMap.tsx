"use client";
import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";
import styles from "./EvidenceMap.module.css";

type MapAnchor = {
  id: string;
  name: string;
  layer: "official" | "community";
  coords?: { lat: number; lon: number };
  suburb: string;
  phone?: string;
};

export function EvidenceMap({ origin, anchors }: { origin: { lat: number; lon: number }; anchors: MapAnchor[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [degraded, setDegraded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let map: LeafletMap | null = null;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !ref.current) return;

      map = L.map(ref.current, { zoomControl: true, attributionControl: false }).setView([origin.lat, origin.lon], 13);

      const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "© OpenStreetMap"
      });
      let degradedHit = false;
      tiles.on("tileerror", () => {
        if (degradedHit) return;
        degradedHit = true;
        setDegraded(true);
      });
      tiles.addTo(map);

      L.circleMarker([origin.lat, origin.lon], {
        radius: 5, color: "var(--accent)", fillColor: "var(--accent)", fillOpacity: 1
      }).addTo(map);

      anchors
        .filter((a) => a.coords)
        .forEach((a) => {
          const cls = a.layer === "official" ? "loop-marker-official" : "loop-marker-community";
          const icon = L.divIcon({ className: cls, iconSize: [12, 12], iconAnchor: [6, 6] });
          const m = L.marker([a.coords!.lat, a.coords!.lon], { icon }).addTo(map!);
          const layerLabel = a.layer === "official" ? "Official recovery" : "Community repair";
          const phoneHtml = a.phone ? `<br/><a href="tel:${a.phone}">${a.phone}</a>` : "";
          m.bindPopup(
            `<strong>${a.name}</strong><br/><em>${a.suburb}</em><br/><span style="font-family:var(--font-plex-mono);font-size:0.7rem">${layerLabel}</span>${phoneHtml}`
          );
        });
    })();
    return () => {
      cancelled = true;
      if (map) map.remove();
    };
  }, [origin.lat, origin.lon, anchors]);

  return (
    <div className={styles.wrap}>
      <div ref={ref} className={styles.map} role="img" aria-label="Map of capable destinations" />
      {degraded && (
        <p className={styles.degrade}>
          Map tiles unavailable behind this network. The list below has every result and is fully functional.
        </p>
      )}
    </div>
  );
}
