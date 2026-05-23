import { loadAnchors, routeDestinations, geocode, isInGreaterMelbourne, type Category } from "@loop/core";
import { Masthead } from "@/components/broadsheet/Masthead";
import { FreshnessStamp } from "@/components/loop/atoms/FreshnessStamp";
import { ResultsColumn } from "@/components/loop/ResultsColumn";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

async function resolveOrigin(loc: string) {
  if (loc.toLowerCase().trim() === "brunswick") return { lat: -37.7670, lon: 144.9612 };
  try {
    const g = await geocode(loc);
    if (!isInGreaterMelbourne(g.lat, g.lon)) return null;
    return { lat: g.lat, lon: g.lon };
  } catch {
    return null;
  }
}

export default async function RoutePage({ searchParams }: { searchParams: Promise<{ cat?: string; loc?: string }> }) {
  const sp = await searchParams;
  const cat = (sp.cat ?? "ewaste.small-appliance") as Category;
  const loc = sp.loc ?? "Brunswick";
  const origin = await resolveOrigin(loc);

  if (!origin) {
    return (
      <main className={styles.main}>
        <Masthead />
        <section className={styles.error}>
          <h2>That address didn&rsquo;t resolve inside Greater Melbourne.</h2>
          <p>Try <a href={`/route?cat=${encodeURIComponent(cat)}&loc=Brunswick`}>Brunswick</a> or return to the picker.</p>
        </section>
      </main>
    );
  }

  const { official, community, meta } = await loadAnchors();
  const { destinations, fallback } = routeDestinations({
    category: cat,
    origin,
    radiusMeters: 8000,
    anchors: [...official, ...community]
  });

  return (
    <main className={styles.main}>
      <Masthead />
      <section className={styles.queryEcho}>
        <h2 className={styles.h2}>{loc} — capable destinations for <em>{cat}</em></h2>
        <FreshnessStamp officialAsOf={meta.officialAsOf} communityAsOf={meta.communityAsOf} />
        <p className={styles.legend}>
          Ranked <strong>reuse / repair first</strong>, then by distance. Capability shown is <em>capable-in-principle</em> — confirm with the venue before you go.
        </p>
      </section>
      <ResultsColumn destinations={destinations} category={cat} fallback={fallback} />
    </main>
  );
}
