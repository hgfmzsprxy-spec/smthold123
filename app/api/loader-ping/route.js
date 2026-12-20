export const dynamic = "force-dynamic";

/**
 * Desktop loader "Servers" page: the Supabase servers the loader can use, so it can ping them directly and let the
 * user pick one. Everything here is public already (the browser gets the same URL and anon key).
 *
 * The site's own project is always listed first ("primary": NEXT_PUBLIC_SUPABASE_URL, SUPABASE_REGION such as
 * "eu-west-1 (Ireland)", NEXT_PUBLIC_SUPABASE_ANON_KEY). More can be added with SUPABASE_SERVERS, a JSON array of
 * { "id", "region", "url", "anonKey" }.
 */
function primaryServer() {
  return {
    id: "primary",
    region: String(process.env.SUPABASE_REGION || "").trim(),
    url: String(process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim().replace(/\/+$/, ""),
    key: String(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim(),
  };
}

function extraServers() {
  try {
    const list = JSON.parse(String(process.env.SUPABASE_SERVERS || "[]"));
    if (!Array.isArray(list)) return [];
    return list
      .map((entry) => ({
        id: String(entry?.id || "").trim(),
        region: String(entry?.region || "").trim(),
        url: String(entry?.url || "").trim().replace(/\/+$/, ""),
        key: String(entry?.anonKey || "").trim(),
      }))
      .filter((entry) => entry.id && entry.id !== "primary" && /^https:\/\//.test(entry.url) && entry.key);
  } catch {
    return [];
  }
}

export function GET() {
  const primary = primaryServer();
  const servers = [primary, ...extraServers()].filter((server) => server.url && server.key);
  return Response.json(
    {
      ok: true,
      servers,
      // Kept for loaders built before the server list.
      supabaseUrl: primary.url,
      supabaseRegion: primary.region,
      supabaseKey: primary.key,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
