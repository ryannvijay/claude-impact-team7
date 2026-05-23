import styles from "./OpenNowBadge.module.css";

type State = "open" | "closed" | "unknown";

export function OpenNowBadge({ state, phone }: { state: State; phone?: string }) {
  if (state === "open")   return <span className={`${styles.dot} ${styles.open}`}>Open now</span>;
  if (state === "closed") return <span className={`${styles.dot} ${styles.closed}`}>Closed</span>;
  return (
    <span className={`${styles.dot} ${styles.unknown}`}>
      Hours unknown — {phone ? <a href={`tel:${phone}`}>call to confirm</a> : "call to confirm"}
    </span>
  );
}
