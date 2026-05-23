"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { TAXONOMY, type Category, type CategoryTop } from "@loop/core/client";
import styles from "./ItemPicker.module.css";

export function ItemPicker() {
  const router = useRouter();
  const [top, setTop] = useState<CategoryTop | null>(null);
  const [leaf, setLeaf] = useState<Category | null>(null);
  const [suburb, setSuburb] = useState("Brunswick");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!leaf) return;
    router.push(`/route?cat=${encodeURIComponent(leaf)}&loc=${encodeURIComponent(suburb)}`);
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      <fieldset className={`${styles.fieldset} ${styles.tops}`}>
        <legend className={styles.legend}>What do you have?</legend>
        {(Object.keys(TAXONOMY) as CategoryTop[]).map((k) => (
          <button
            type="button"
            key={k}
            className={`${styles.topBtn} ${top === k ? styles.topActive : ""} ${TAXONOMY[k].hero ? styles.hero : ""}`}
            onClick={() => { setTop(k); setLeaf(null); }}
          >
            {TAXONOMY[k].label}
            {TAXONOMY[k].hero && <span className={styles.heroTag}>Hero</span>}
          </button>
        ))}
      </fieldset>

      {top && (
        <fieldset className={`${styles.fieldset} ${styles.leaves}`}>
          <legend className={styles.legend}>Pick a type</legend>
          {TAXONOMY[top].leaves.map((l) => (
            <label key={l.value} className={`${styles.leafLabel} ${leaf === l.value ? styles.leafActive : ""}`}>
              <input
                type="radio"
                name="leaf"
                value={l.value}
                checked={leaf === l.value}
                onChange={() => setLeaf(l.value)}
              />
              {l.label}
            </label>
          ))}
        </fieldset>
      )}

      <label className={styles.suburb}>
        Where are you?
        <input
          type="text"
          value={suburb}
          onChange={(e) => setSuburb(e.target.value)}
          placeholder="Brunswick"
        />
      </label>

      <button type="submit" className={styles.submit} disabled={!leaf}>
        Find the nearest reuse path →
      </button>
    </form>
  );
}
