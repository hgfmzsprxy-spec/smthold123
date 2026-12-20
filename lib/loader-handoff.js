import crypto from "crypto";

/**
 * "Launch" on /loader signs the desktop loader in as the site's user ("handoff").
 *
 * The site asks the loader (on 127.0.0.1) for a PKCE challenge, the server mints a separate Supabase session for
 * the signed-in user and seals its refresh token together with that challenge into a short-lived code. The loader
 * trades the code for its login with the verifier that never left the loader, so a leaked code is useless.
 * The code is sealed with AES-256-GCM under a key derived from the service-role key: no table, no new secret.
 */
export const HANDOFF_TTL_MS = 2 * 60 * 1000;

function sealKey() {
  const secret = String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!secret) throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY.");
  return crypto.createHash("sha256").update(`loader-handoff:${secret}`).digest();
}

export function sealHandoff(payload) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", sealKey(), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(payload), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64url");
}

/** The sealed payload, or null when the code is malformed, tampered with or not ours. */
export function openHandoff(code) {
  try {
    const raw = Buffer.from(String(code || ""), "base64url");
    if (raw.length < 12 + 16 + 2) return null;
    const decipher = crypto.createDecipheriv("aes-256-gcm", sealKey(), raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    const text = Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** PKCE S256, as the loader computes it: base64url(sha256(verifier)), 43 characters. */
export function pkceChallenge(verifier) {
  return crypto.createHash("sha256").update(String(verifier || "")).digest("base64url");
}

export function isPkceChallenge(value) {
  return /^[A-Za-z0-9_-]{43}$/.test(String(value || ""));
}
