"use client";
import dynamic from "next/dynamic";
import type { Anchor, Coords } from "@loop/core";

// next/dynamic with ssr:false must live in a Client Component (Next.js 15 constraint).
// This thin wrapper lets the Server Component route/page.tsx safely render the map.
export const EvidenceMapLazy = dynamic<{ origin: Coords; anchors: Anchor[] }>(
  () => import("./EvidenceMap").then((m) => m.EvidenceMap),
  { ssr: false, loading: () => <div style={{ height: 320, background: "var(--paper-soft)" }} /> }
);
