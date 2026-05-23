import styles from "./LayerBadge.module.css";

export function LayerBadge({ layer }: { layer: "official" | "community" }) {
  const label = layer === "official" ? "Official recovery" : "Community repair";
  return <span className={`${styles.badge} ${styles[layer]}`} aria-label={`${label} layer`}>{label}</span>;
}
