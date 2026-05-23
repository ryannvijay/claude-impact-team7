import { LayerBadge } from "./atoms/LayerBadge";
import { PathwayTierBadge } from "./atoms/PathwayTierBadge";
import { OpenNowBadge } from "./atoms/OpenNowBadge";
import styles from "./DestinationCard.module.css";

type Props = {
  rank: number;
  name: string;
  suburb: string;
  distanceM: number;
  pathwayTier: "reuse" | "repair" | "recycle";
  layer: "official" | "community";
  openNow: "open" | "closed" | "unknown";
  canPatTest: boolean;
  phone?: string;
  sourceUrl: string;
  onExpand?: () => void;
  expanded?: boolean;
};

export function DestinationCard(p: Props) {
  const km = (p.distanceM / 1000).toFixed(p.distanceM < 1000 ? 2 : 1);
  return (
    <article className={`${styles.card} ${p.rank === 1 ? styles.top : ""}`}>
      <div className={styles.rankRule}><span className={styles.rank}>{String(p.rank).padStart(2, "0")}</span></div>
      <div className={styles.body}>
        <header className={styles.head}>
          <h3 className={styles.name}>{p.name}</h3>
          <div className={styles.meta}>
            <span className={styles.suburb}>{p.suburb}</span>
            <span className={styles.dot}>·</span>
            <span className={styles.distance}>{km} km</span>
          </div>
        </header>
        <div className={styles.badges}>
          <PathwayTierBadge tier={p.pathwayTier} />
          <LayerBadge layer={p.layer} />
          <OpenNowBadge state={p.openNow} phone={p.phone} />
          {p.canPatTest && <span className={styles.pat}>PAT-capable in principle</span>}
        </div>
        <p className={styles.nudge}>Confirm capability with the venue before you go.</p>
        <div className={styles.actions}>
          {p.phone && <a href={`tel:${p.phone}`} className={styles.btn}>Call</a>}
          <a href={p.sourceUrl} target="_blank" rel="noreferrer" className={styles.btn}>Details</a>
          <button type="button" className={styles.btn} onClick={p.onExpand}>{p.expanded ? "Hide impact" : "See impact"}</button>
        </div>
      </div>
    </article>
  );
}
