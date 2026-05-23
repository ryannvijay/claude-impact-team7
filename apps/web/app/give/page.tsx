"use client";
import { useState } from "react";
import { Masthead } from "@/components/broadsheet/Masthead";
import { P2PBoard } from "@/components/loop/P2PBoard";
import { P2PPostForm } from "@/components/loop/P2PPostForm";
import styles from "./page.module.css";

export default function GivePage() {
  const [tick, setTick] = useState(0);

  return (
    <main className={styles.main}>
      <Masthead />

      <section className={styles.hero}>
        <div className={styles.heroText}>
          <div className={styles.kicker}>Peer-to-peer · No accounts · Greater Melbourne</div>
          <h1 className={styles.h1}>Give &amp; claim</h1>
          <p className={styles.lede}>
            Something still usable sitting in your hallway? Post it here.
            A neighbour can claim it — their request reveals your contact so
            you hand it over directly. Free, no accounts, no middleman.
          </p>
        </div>
        <div className={styles.heroPill}>
          <span className={styles.pillIcon}>♻</span>
          <span className={styles.pillText}>Every item posted keeps one thing out of the bin.</span>
        </div>
      </section>

      <div className={styles.grid}>
        <aside className={styles.aside}>
          <P2PPostForm onPosted={() => setTick((t) => t + 1)} />
          <div className={styles.howItWorks}>
            <h3 className={styles.howTitle}>How it works</h3>
            <ol className={styles.howList}>
              <li>Post your item with a suburb and contact (hidden until claimed).</li>
              <li>Someone nearby clicks Claim — your contact is revealed only to them.</li>
              <li>You arrange a handover directly. Mark it collected when done.</li>
            </ol>
          </div>
        </aside>

        <div className={styles.boardCol}>
          <P2PBoard key={tick} />
        </div>
      </div>
    </main>
  );
}
