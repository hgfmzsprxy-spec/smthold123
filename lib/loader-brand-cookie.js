/** Brand of the last opened branded product page, so the Discord login return can restore it. */
export const LOADER_BRAND_COOKIE = "loader_brand";

export function rememberLoaderBrand(brandSlug) {
  document.cookie = `${LOADER_BRAND_COOKIE}=${encodeURIComponent(brandSlug)}; path=/loader; SameSite=Lax`;
}
