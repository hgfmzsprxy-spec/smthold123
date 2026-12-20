import { getLicenseRemainingMs, isFrozenLicense } from "./license-freeze";

/**
 * Remaining time per product for the desktop loader, e.g. "fortnite-private=86400;rob-run=lifetime".
 * Seconds instead of a date, so a wrong clock on the user's PC does not matter.
 * With several active keys for one product the longest one counts. A license frozen for Maintenance
 * reports the time it kept when it was frozen.
 */
export function formatLoaderSubscriptions(activeLicenses, appIdsBySlug, now = Date.now()) {
  const parts = [];
  for (const [slug, appId] of Object.entries(appIdsBySlug)) {
    const seconds = activeLicenses
      .filter((license) => license.app_id === appId)
      .map((license) => {
        if (isFrozenLicense(license)) {
          const remainingMs = getLicenseRemainingMs(license, now);
          return remainingMs == null || !Number.isFinite(remainingMs) ? Infinity : Math.floor(remainingMs / 1000);
        }
        return license.expires_at ? Math.floor((new Date(license.expires_at).getTime() - now) / 1000) : Infinity;
      });
    if (!seconds.length) continue;
    const longest = Math.max(...seconds);
    parts.push(`${slug}=${longest === Infinity ? "lifetime" : longest}`);
  }
  return parts.join(";");
}

/**
 * Products whose active license is frozen (e.g. the product is in Maintenance), as "slug;slug".
 * The desktop loader shows "(frozen)" next to the countdown for these, since their remaining time
 * is paused server-side and the locally-ticking value is only the time captured at freeze.
 */
export function formatFrozenSlugs(activeLicenses, appIdsBySlug) {
  const slugs = [];
  for (const [slug, appId] of Object.entries(appIdsBySlug)) {
    if (activeLicenses.some((license) => license.app_id === appId && isFrozenLicense(license))) {
      slugs.push(slug);
    }
  }
  return slugs.join(";");
}
