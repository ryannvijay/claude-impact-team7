"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import styles from "./Masthead.module.css";
import { ThemeToggle } from "./ThemeToggle";

export function Masthead() {
  const ref = useRef<HTMLHeadingElement>(null);
  const pathname = usePathname() ?? "/";
  const onGive = pathname.startsWith("/give");
  const onFind = !onGive; // "/" and "/route" both belong to the find-a-destination flow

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
        <nav className={styles.nav} aria-label="Primary">
          <Link
            href="/give"
            className={`${styles.navLink} ${styles.navGive} ${onGive ? styles.navActive : ""}`}
            aria-current={onGive ? "page" : undefined}
          >
            Give &amp; claim
          </Link>
          <Link
            href="/"
            className={`${styles.navLink} ${styles.navFind} ${onFind ? styles.navActive : ""}`}
            aria-current={onFind ? "page" : undefined}
          >
            Find a destination
          </Link>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
