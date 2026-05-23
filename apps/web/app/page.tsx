import styles from "./page.module.css";
import { Masthead } from "@/components/broadsheet/Masthead";
import { ItemPicker } from "@/components/loop/ItemPicker";
import { ExtensionTile } from "@/components/loop/ExtensionTile";

export default function HomePage() {
  return (
    <main className={styles.main}>
      <Masthead />

      <section className={styles.hero}>
        <div className={styles.heroText}>
          <div className={styles.kicker}>Reuse · Repair · Recycle · Greater Melbourne</div>
          <h1 className={styles.h1}>Find a destination</h1>
          <p className={styles.lede}>
            Holding something broken, unwanted, or end-of-life? Pick a category and
            enter your suburb. We&rsquo;ll point you to the nearest <strong>open, reachable,
            capable</strong> place that can keep it in use — ranked reuse-first.
          </p>
        </div>
        <div className={styles.heroPill}>
          <span className={styles.pillIcon}>⟳</span>
          <span className={styles.pillText}>Tools, appliances and e-waste belong in hands, not landfill.</span>
        </div>
      </section>

      <ItemPicker />
      <section className={styles.tiles}>
        <h2 className={styles.h2}>Designed extensions</h2>
        <p className={styles.note}>Read the design surface in <code>docs/extension-points.md</code>.</p>
        <div className={styles.grid}>
          <ExtensionTile
            title="Parts matchmaker"
            blurb="Need a kettle thermostat or a laptop battery? Match the part to anyone listing the donor item or a community repair org that parts out donors."
            docHref="#"
          />
          <ExtensionTile
            title="Repair-skills lane"
            blurb="Learn the fix instead of paying for it. Pair residents with the right repair clinic, makerspace, or online walkthrough — keyed to the item and the suburb."
            docHref="#"
          />
          <ExtensionTile
            title="Crisis &amp; wellbeing"
            blurb="When disposal is part of a harder moment — financial hardship, displacement — surface the nearest tier-matched service alongside the reuse path."
            docHref="#"
          />
        </div>
      </section>
    </main>
  );
}
