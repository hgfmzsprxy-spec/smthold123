import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LoaderDetailPage } from "../../../components/Site";
import { LOADER_BRAND_COOKIE } from "../../../../lib/loader-brand-cookie";

const BRAND_SLUG = /^[a-z0-9][a-z0-9-]+$/;

// Product pages are reachable only from branded (reseller) loaders: /loader/{slug}?{brand}.
// Without a brand the visitor goes to the main /loader.
export default async function Page({ params, searchParams }) {
  const resolvedParams = await params;
  const query = (await searchParams) || {};
  const productSlug = Array.isArray(resolvedParams?.slug)
    ? resolvedParams.slug[0]
    : resolvedParams?.slug;

  // The brand is a bare key ("?mybrand"); keys with a value (code=, fbclid=) are something else.
  let brandSlug =
    Object.keys(query)
      .filter((key) => query[key] === "")
      .map((key) => key.trim().toLowerCase())
      .find((key) => BRAND_SLUG.test(key)) || "";

  if (!brandSlug) {
    // Discord login returns here as ?code= / ?error= without the brand; take it from the cookie.
    const isLoginReturn = Boolean(query.code || query.error);
    if (!isLoginReturn) redirect("/loader");

    const remembered = (await cookies()).get(LOADER_BRAND_COOKIE)?.value || "";
    if (BRAND_SLUG.test(remembered)) brandSlug = remembered;
  }

  return <LoaderDetailPage slug={productSlug} brandSlug={brandSlug} />;
}
