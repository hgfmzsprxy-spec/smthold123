"use client";

import { ArrowRight, Check, X } from "lucide-react";
import Link from "next/link";
import { DISCORD_INVITE_URL } from "../../lib/discord";
import { SHOP_PRODUCTS } from "../../lib/shop-products";
import { isWindowsSupported, WINDOWS_10, WINDOWS_11 } from "../../lib/windows-versions";
import { PageChrome } from "./Site";
import styles from "./WindowsPage.module.css";

function VersionTable({ name, versions }) {
  const full = versions.filter(({ supported }) => supported === true).length;
  return (
    <section className={styles.system} data-reveal>
      <header>
        <h2>{name}</h2>
        <p>
          <strong>{full}</strong> of {versions.length} versions fully supported
        </p>
      </header>
      <div className={styles.table}>
        <table>
          <thead>
            <tr>
              <th scope="col">Version</th>
              <th scope="col" className={styles.build}>
                Build
              </th>
              {SHOP_PRODUCTS.map(({ slug, name: product }) => (
                <th key={slug} scope="col">
                  <Link href={`/product/${slug}`}>
                    <img src={`/images/best-sellers/logos/${slug}.webp`} alt={product} title={product} draggable={false} />
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {versions.map((row) => (
              <tr key={row.build} data-off={!row.supported || undefined}>
                <th scope="row">
                  {row.version}
                  <small>{row.build}</small>
                </th>
                <td className={styles.build}>{row.build}</td>
                {SHOP_PRODUCTS.map(({ slug }) => (
                  <td key={slug}>
                    {isWindowsSupported(row, slug) ? (
                      <Check className={styles.yes} strokeWidth={2.4} aria-label="Supported" />
                    ) : (
                      <X className={styles.no} strokeWidth={2.2} aria-label="Not supported" />
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** Which product works on which version of Windows. */
export default function WindowsPage() {
  return (
    <PageChrome active="windows">
      <main className={`container ${styles.page}`}>
        <header className={styles.intro} data-reveal>
          <div>
            <span>Compatibility</span>
            <h1>Supported Windows versions</h1>
          </div>
          <p>
            Memory Integrity (HVCI) has to be off. Secure Boot, TPM and CPU virtualization can stay as they are.
          </p>
        </header>

        <div className={styles.systems}>
          <VersionTable name="Windows 11" versions={WINDOWS_11} />
          <VersionTable name="Windows 10" versions={WINDOWS_10} />
        </div>

        <aside className={styles.help} data-reveal>
          <h2>Not sure which version you have?</h2>
          <p>
            Press <strong>Win + R</strong> on your keyboard, type <strong>winver</strong> and press <strong>Enter</strong>. A
            small window shows your version and build, so you can compare them with the tables above. Still not sure?{" "}
            <a href={DISCORD_INVITE_URL} target="_blank" rel="noreferrer">
              <ArrowRight strokeWidth={2.2} aria-hidden="true" />
              Ask on Discord
            </a>
          </p>
        </aside>
      </main>
    </PageChrome>
  );
}
