"use client";
import { useEffect, useState } from "react";
import styles from "./ThemeToggle.module.css";

export function ThemeToggle() {
  const [theme, setTheme] = useState<"morning" | "evening">("morning");
  useEffect(() => {
    document.documentElement.dataset["theme"] = theme;
  }, [theme]);
  return (
    <button
      className={styles.btn}
      onClick={() => setTheme((t) => (t === "morning" ? "evening" : "morning"))}
      aria-label={`Switch to ${theme === "morning" ? "evening" : "morning"} theme`}
    >
      {theme === "morning" ? "Evening edition" : "Morning edition"}
    </button>
  );
}
