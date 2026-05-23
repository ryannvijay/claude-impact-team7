import styles from "./FreshnessStamp.module.css";

export function FreshnessStamp({ officialAsOf, communityAsOf }: { officialAsOf: string; communityAsOf: string }) {
  return (
    <p className={styles.stamp} aria-label="Data freshness">
      Data as of <time dateTime={officialAsOf}>{officialAsOf}</time> (official) ·
      <time dateTime={communityAsOf}> {communityAsOf}</time> (community). Snapshot — confirm with the venue before you go.
    </p>
  );
}
