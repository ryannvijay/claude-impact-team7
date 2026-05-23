import styles from "./page.module.css";
import { Masthead } from "@/components/broadsheet/Masthead";
import { ItemPicker } from "@/components/loop/ItemPicker";

export default function HomePage() {
  return (
    <main className={styles.main}>
      <Masthead />
      <p className={styles.lede}>
        <span className={styles.dropcap}>I</span>ntercept the moment of disposal. The Loop maps Greater Melbourne&rsquo;s
        repair, reuse, and recovery ecosystem so the nearest capable place is one tap away.
      </p>
      <ItemPicker />
    </main>
  );
}
