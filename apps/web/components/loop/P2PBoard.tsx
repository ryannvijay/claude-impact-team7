"use client";
import { useEffect, useState } from "react";
import styles from "./P2PBoard.module.css";

type Listing = {
  id: string;
  title: string;
  category: string;
  suburb: string;
  status: "open" | "claimed" | "collected";
  createdAt: string;
  claimedAt?: string | null;
  contactEmail?: string;
  contactPhone?: string;
};

function categoryLabel(cat: string): string {
  const map: Record<string, string> = {
    "ewaste.phone": "Phone / laptop / tablet",
    "ewaste.battery": "Battery",
    "ewaste.large-appliance": "Large appliance",
    "ewaste.small-appliance": "Small appliance",
    "ewaste.cables": "Cables & misc",
    "tools.power-tool": "Power tool",
    "tools.hand-tool": "Hand tool",
    "appliances.small": "Small appliance",
    "goods.furniture": "Furniture",
    "goods.textiles": "Textiles / clothing",
    "goods.misc": "Miscellaneous",
  };
  return map[cat] ?? cat;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 2) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function P2PBoard() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Record<string, Listing>>({});
  const [flash, setFlash] = useState<string | null>(null);

  async function refresh() {
    const r = await fetch("/api/p2p", { cache: "no-store" });
    const j = await r.json();
    setListings(j.listings);
    setLoading(false);
  }
  useEffect(() => { void refresh(); }, []);

  function showFlash(msg: string) {
    setFlash(msg);
    setTimeout(() => setFlash(null), 3000);
  }

  async function claim(id: string) {
    setBusy(id);
    const r = await fetch(`/api/p2p/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "claim" }),
    });
    if (r.status === 409) {
      showFlash("Already claimed by someone else — refreshing.");
      await refresh();
      setBusy(null);
      return;
    }
    const j = (await r.json()) as Listing;
    setRevealed((s) => ({ ...s, [id]: j }));
    await refresh();
    setBusy(null);
    showFlash("Claimed! Contact details revealed below.");
  }

  async function collect(id: string) {
    setBusy(id);
    await fetch(`/api/p2p/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "collect" }),
    });
    await refresh();
    setBusy(null);
    showFlash("Marked collected — one less thing in landfill.");
  }

  const open      = listings.filter((l) => l.status === "open");
  const claimed   = listings.filter((l) => l.status === "claimed");
  const collected = listings.filter((l) => l.status === "collected");
  const total     = listings.length;

  return (
    <section className={styles.board} aria-label="Give board">

      {/* Stats strip */}
      <div className={styles.stats} role="img" aria-label="Board statistics">
        <div className={styles.stat}>
          <span className={styles.statNum}>{open.length}</span>
          <span className={styles.statLabel}>open</span>
        </div>
        <div className={styles.statDiv} />
        <div className={styles.stat}>
          <span className={styles.statNum}>{claimed.length}</span>
          <span className={styles.statLabel}>claimed</span>
        </div>
        <div className={styles.statDiv} />
        <div className={styles.stat}>
          <span className={`${styles.statNum} ${styles.green}`}>{collected.length}</span>
          <span className={styles.statLabel}>found homes</span>
        </div>
        {total > 0 && (
          <>
            <div className={styles.statDiv} />
            <div className={styles.stat}>
              <span className={styles.statLabel}>{total} thing{total !== 1 ? "s" : ""} in The Loop</span>
            </div>
          </>
        )}
      </div>

      {flash && <div className={styles.flash} role="status">{flash}</div>}

      {/* Open listings */}
      <h2 className={styles.h2}>
        Available now
        {open.length > 0 && <span className={styles.badge}>{open.length}</span>}
      </h2>
      {loading && <p className={styles.empty}>Loading…</p>}
      {!loading && open.length === 0 && (
        <p className={styles.empty}>No open listings right now — post yours using the form →</p>
      )}
      <ul className={styles.list}>
        {open.map((l) => (
          <li key={l.id} className={styles.card}>
            <div className={styles.cardTop}>
              <div>
                <div className={styles.title}>{l.title}</div>
                <div className={styles.meta}>
                  <span className={styles.suburb}>{l.suburb}</span>
                  <span className={styles.dot}>·</span>
                  <span className={styles.cat}>{categoryLabel(l.category)}</span>
                  <span className={styles.dot}>·</span>
                  <span className={styles.time}>{timeAgo(l.createdAt)}</span>
                </div>
              </div>
              <button
                disabled={busy === l.id}
                onClick={() => claim(l.id)}
                className={styles.claimBtn}
              >
                {busy === l.id ? "Claiming…" : "Claim →"}
              </button>
            </div>
          </li>
        ))}
      </ul>

      {/* Claimed listings */}
      {claimed.length > 0 && (
        <>
          <h2 className={styles.h2}>
            Claimed
            <span className={styles.badge}>{claimed.length}</span>
          </h2>
          <ul className={styles.list}>
            {claimed.map((l) => {
              const r = revealed[l.id];
              return (
                <li key={l.id} className={`${styles.card} ${styles.claimedCard}`}>
                  <div className={styles.cardTop}>
                    <div>
                      <div className={styles.title}>{l.title}</div>
                      <div className={styles.meta}>
                        <span className={styles.suburb}>{l.suburb}</span>
                        <span className={styles.dot}>·</span>
                        <span className={styles.cat}>{categoryLabel(l.category)}</span>
                      </div>
                      {r && (
                        <div className={styles.contact}>
                          <span className={styles.contactLabel}>Contact: </span>
                          {r.contactEmail && (
                            <a href={`mailto:${r.contactEmail}`} className={styles.contactLink}>
                              {r.contactEmail}
                            </a>
                          )}
                          {r.contactPhone && (
                            <a href={`tel:${r.contactPhone}`} className={styles.contactLink}>
                              {r.contactPhone}
                            </a>
                          )}
                        </div>
                      )}
                      {!r && (
                        <div className={styles.contactHint}>Claim to reveal contact details</div>
                      )}
                    </div>
                    <button
                      disabled={busy === l.id}
                      onClick={() => collect(l.id)}
                      className={styles.collectBtn}
                    >
                      {busy === l.id ? "Marking…" : "Mark collected ✓"}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {/* Collected listings */}
      {collected.length > 0 && (
        <>
          <h2 className={styles.h2}>
            <span className={styles.greenText}>Found homes</span>
            <span className={`${styles.badge} ${styles.greenBadge}`}>{collected.length}</span>
          </h2>
          <ul className={styles.list}>
            {collected.map((l) => (
              <li key={l.id} className={`${styles.card} ${styles.collectedCard}`}>
                <div className={styles.title}>{l.title}</div>
                <div className={styles.meta}>
                  <span className={styles.suburb}>{l.suburb}</span>
                  <span className={styles.dot}>·</span>
                  <span className={styles.cat}>{categoryLabel(l.category)}</span>
                  <span className={styles.dot}>·</span>
                  <span className={styles.greenText}>diverted from landfill</span>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
