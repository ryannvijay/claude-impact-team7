import styles from "./PathwayTierBadge.module.css";

type Tier = "reuse" | "repair" | "recycle";
const LABEL: Record<Tier, string> = {
  reuse:   "Reuse — keeps it in use",
  repair:  "Repair — keeps it in use",
  recycle: "Recycle — recovers materials"
};

export function PathwayTierBadge({ tier }: { tier: Tier }) {
  return <span className={`${styles.tier} ${styles[tier]}`}>{LABEL[tier]}</span>;
}
