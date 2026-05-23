import styles from "./ExtensionTile.module.css";

type Props = {
  title: string;
  blurb: string;
  docHref: string;
  badge?: string;
};

export function ExtensionTile({ title, blurb, docHref, badge = "Coming soon" }: Props) {
  return (
    <article className={styles.tile}>
      <span className={styles.badge}>{badge}</span>
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.blurb}>{blurb}</p>
      <a className={styles.link} href={docHref}>How it&rsquo;s designed &rarr;</a>
    </article>
  );
}
