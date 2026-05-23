"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import styles from "./Masthead.module.css";
import { ThemeToggle } from "./ThemeToggle";

export function Masthead() {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    gsap.fromTo(
      ref.current,
      { fontWeight: 340 },
      { fontWeight: 580, duration: 1.1, ease: "power2.out" }
    );
  }, []);
  return (
    <header className={styles.header}>
      <div className={styles.kicker}>Greater Melbourne · Circular Resource Ecosystem · Vol. 1</div>
      <h1 ref={ref} className={styles.title}>THE LOOP</h1>
      <div className={styles.rule} />
      <div className={styles.subline}>
        <span>The reuse path, fast and legible.</span>
        <ThemeToggle />
      </div>
    </header>
  );
}
