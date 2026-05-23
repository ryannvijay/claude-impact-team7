import { LayerBadge } from "./atoms/LayerBadge";
import { FreshnessStamp } from "./atoms/FreshnessStamp";
import styles from "./LayerLegend.module.css";

export function LayerLegend({ officialAsOf, communityAsOf }: { officialAsOf: string; communityAsOf: string }) {
  return (
    <aside className={styles.legend} aria-label="Map legend and freshness">
      <div className={styles.row}>
        <span className={styles.swatchOfficial} aria-hidden="true" />
        <LayerBadge layer="official" />
        <span className={styles.note}>Data-backed recovery infrastructure (council, NTCRS, retailer drop-offs).</span>
      </div>
      <div className={styles.row}>
        <span className={styles.swatchCommunity} aria-hidden="true" />
        <LayerBadge layer="community" />
        <span className={styles.note}>Curated, named community repair / reuse anchors.</span>
      </div>
      <FreshnessStamp officialAsOf={officialAsOf} communityAsOf={communityAsOf} />
    </aside>
  );
}
