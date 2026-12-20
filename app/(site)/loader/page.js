import { LoaderPage } from "../../components/Site";

export default async function Page({ searchParams }) {
  const params = await searchParams;
  let brandSlug = "";
  if (params && typeof params === "object") {
    for (const key of Object.keys(params)) {
      // The reseller brand is a BARE query key with no value: "/loader?myreseller".
      // Keys that carry a value (OAuth "?code=...&state=...", "?error=...", analytics,
      // etc.) are never a brand — otherwise the Discord login return "/loader?code=..."
      // would render the branded product grid instead of the main hub.
      if (params[key] !== "") continue;
      const normalized = String(key || "").trim().toLowerCase();
      if (/^[a-z0-9][a-z0-9-]{1,}$/.test(normalized)) {
        brandSlug = normalized;
        break;
      }
    }
  }
  return <LoaderPage brandSlug={brandSlug} />;
}
