"use client";
import { useState } from "react";
import { DestinationCard } from "./DestinationCard";
import { ImpactReceipt } from "./ImpactReceipt";
import styles from "./ResultsColumn.module.css";

type Dest = {
  id: string; name: string; suburb: string; distanceM: number;
  pathwayTier: "reuse" | "repair" | "recycle";
  layer: "official" | "community";
  openNow: "open" | "closed" | "unknown";
  canPatTest: boolean; phone?: string; sourceUrl: string;
};

export function ResultsColumn({ destinations, category, fallback }: { destinations: Dest[]; category: string; fallback?: string }) {
  const [openId, setOpenId] = useState<string | null>(destinations[0]?.id ?? null);

  if (destinations.length === 0) {
    const message =
      fallback === "no-pat-nearby"
        ? "No PAT-capable destination in range. The nearest official recovery point can still take this item on the recycle pathway — confirm before you go."
        : "Nothing capable in this radius. Try widening the search, or use the nearest place that accepts donations and confirm by phone first.";
    return (
      <div className={styles.empty}>
        <h3>No capable destination found</h3>
        <p>{message}</p>
        <a href="/" className={styles.cta}>Try again</a>
      </div>
    );
  }

  return (
    <div className={styles.col}>
      {destinations.map((d, i) => (
        <div key={d.id}>
          <DestinationCard
            rank={i + 1}
            {...d}
            expanded={openId === d.id}
            onExpand={() => setOpenId(openId === d.id ? null : d.id)}
          />
          {openId === d.id && <ImpactReceipt category={category} pathway={d.pathwayTier} qty={1} />}
        </div>
      ))}
    </div>
  );
}
