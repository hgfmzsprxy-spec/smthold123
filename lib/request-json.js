import { supabase } from "./supabase";

/** Calls this site's API as the signed-in user. Throws an error with the server's message when it fails. */
export async function requestJson(path, options = {}) {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  const response = await fetch(path, {
    ...options,
    headers: { ...options.headers, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    cache: "no-store",
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body?.error || "Something went wrong. Please try again.");
  return body;
}
