"use client";
import { useState } from "react";
import { TAXONOMY, type CategoryTop, type Category } from "@loop/core/client";
import styles from "./P2PPostForm.module.css";

export function P2PPostForm({ onPosted }: { onPosted: () => void }) {
  const [title, setTitle]   = useState("");
  const [top, setTop]       = useState<CategoryTop>("ewaste");
  const [leaf, setLeaf]     = useState<Category>("ewaste.small-appliance");
  const [suburb, setSuburb] = useState("Brunswick");
  const [email, setEmail]   = useState("");
  const [phone, setPhone]   = useState("");
  const [busy, setBusy]     = useState(false);
  const [err, setErr]       = useState<string | null>(null);

  function handleTopChange(t: CategoryTop) {
    setTop(t);
    setLeaf(TAXONOMY[t].leaves[0]!.value);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (!email && !phone) { setErr("Provide an email or phone so someone can reach you."); return; }
    setBusy(true);
    try {
      const r = await fetch("/api/p2p", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title,
          category: leaf,
          suburb,
          contactEmail: email || undefined,
          contactPhone: phone || undefined,
        }),
      });
      if (!r.ok) { setErr("Could not post — try again."); return; }
      setTitle("");
      setEmail("");
      setPhone("");
      onPosted();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className={styles.form} noValidate>
      <div className={styles.formHeader}>
        <h2 className={styles.h2}>Post an item</h2>
        <p className={styles.sub}>Your contact is hidden until someone claims it.</p>
      </div>

      <label className={styles.field}>
        <span className={styles.label}>What are you giving away?</span>
        <input
          className={styles.input}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Working kettle, occasional drip"
          required
        />
      </label>

      <label className={styles.field}>
        <span className={styles.label}>Category</span>
        <select
          className={styles.select}
          value={top}
          onChange={(e) => handleTopChange(e.target.value as CategoryTop)}
        >
          {(Object.keys(TAXONOMY) as CategoryTop[]).map((k) => (
            <option key={k} value={k}>{TAXONOMY[k].label}</option>
          ))}
        </select>
      </label>

      <label className={styles.field}>
        <span className={styles.label}>Type</span>
        <select
          className={styles.select}
          value={leaf}
          onChange={(e) => setLeaf(e.target.value as Category)}
        >
          {TAXONOMY[top].leaves.map((l) => (
            <option key={l.value} value={l.value}>{l.label}</option>
          ))}
        </select>
      </label>

      <label className={styles.field}>
        <span className={styles.label}>Your suburb</span>
        <input
          className={styles.input}
          value={suburb}
          onChange={(e) => setSuburb(e.target.value)}
          required
        />
      </label>

      <label className={styles.field}>
        <span className={styles.label}>Email <span className={styles.opt}>(or phone)</span></span>
        <input
          className={styles.input}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />
      </label>

      <label className={styles.field}>
        <span className={styles.label}>Phone <span className={styles.opt}>(or email)</span></span>
        <input
          className={styles.input}
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="04xx xxx xxx"
        />
      </label>

      {err && <p className={styles.err} role="alert">{err}</p>}

      <button type="submit" disabled={busy || !title} className={styles.submit}>
        {busy ? "Posting…" : "Post to the board"}
      </button>
    </form>
  );
}
