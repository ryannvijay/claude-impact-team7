import styles from "./EstimateCaveat.module.css";

export function EstimateCaveat({ text }: { text: string }) {
  return <p className={styles.caveat}>{text}</p>;
}
