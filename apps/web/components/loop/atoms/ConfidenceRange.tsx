import styles from "./ConfidenceRange.module.css";

export function ConfidenceRange({ low, high, unit, label }: { low: number; high: number; unit: string; label: string }) {
  const same = Math.abs(high - low) < 1e-6;
  return (
    <div className={styles.range}>
      <div className={styles.label}>{label}</div>
      <div className={styles.figure}>
        ≈ <span className={styles.num}>{same ? low.toFixed(0) : `${low.toFixed(0)}–${high.toFixed(0)}`}</span>
        <span className={styles.unit}>{unit}</span>
      </div>
      <div className={styles.caveat}>estimate</div>
    </div>
  );
}
