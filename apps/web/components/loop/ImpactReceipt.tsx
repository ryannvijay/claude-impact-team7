"use client";
import { useEffect, useState } from "react";
import { ConfidenceRange } from "./atoms/ConfidenceRange";
import { EstimateCaveat } from "./atoms/EstimateCaveat";
import styles from "./ImpactReceipt.module.css";

type ImpactResult = {
  massKg: number;
  keptInUse?: { low: number; high: number; unit: string };
  materialRecovered?: { low: number; high: number; unit: string };
  basis: { id: string; label: string; url: string }[];
  confidence: "indicative";
  caveat: string;
};

export function ImpactReceipt({ category, pathway, qty = 1 }: { category: string; pathway: string; qty?: number }) {
  const [data, setData] = useState<ImpactResult | null>(null);
  useEffect(() => {
    fetch(`/api/impact?category=${category}&pathway=${pathway}&qty=${qty}`)
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData(null));
  }, [category, pathway, qty]);

  if (!data) return <p className={styles.loading}>Impact estimate loading…</p>;

  return (
    <section className={styles.receipt} aria-label="Impact receipt">
      <div className={styles.sealRow}>
        <span className={styles.seal}>○</span>
        <h4 className={styles.title}>Impact receipt</h4>
      </div>
      <div className={styles.ranges}>
        {data.keptInUse && (
          <ConfidenceRange
            label="Kept in use (embodied carbon preserved)"
            low={data.keptInUse.low} high={data.keptInUse.high} unit={data.keptInUse.unit}
          />
        )}
        {data.materialRecovered && (
          <ConfidenceRange
            label="Material recovered (recycling pathway)"
            low={data.materialRecovered.low} high={data.materialRecovered.high} unit={data.materialRecovered.unit}
          />
        )}
        {!data.keptInUse && !data.materialRecovered && (
          <p className={styles.mass}>
            Mass diverted: <strong>≈ {data.massKg.toFixed(1)} kg</strong> (no embodied-carbon source for this category)
          </p>
        )}
      </div>
      <EstimateCaveat text={data.caveat} />
      <ul className={styles.sources}>
        {data.basis.map((s) => (
          <li key={s.id}>
            <a href={s.url} target="_blank" rel="noreferrer">{s.label}</a>
          </li>
        ))}
      </ul>
    </section>
  );
}
