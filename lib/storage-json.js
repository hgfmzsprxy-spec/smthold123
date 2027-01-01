import { createHash, randomUUID } from "crypto";
import { getSupabaseAdmin } from "./supabase-admin";

const FRESH_READS_FOLDER = "fresh-reads";

const md5 = (text) => createHash("md5").update(text).digest("hex");

// The last content of files this server read or wrote. It is only used while its checksum is still the stored one.
const MAX_KNOWN_FILES = 100;
const knownFiles = new Map();

function rememberFile(key, text) {
  knownFiles.delete(key);
  knownFiles.set(key, { text, hash: md5(text) });
  if (knownFiles.size > MAX_KNOWN_FILES) knownFiles.delete(knownFiles.keys().next().value);
}

const bucketChecks = new Map();

/** Runs the check that a bucket exists once per server instead of before every read. A failed check runs again. */
export function onceBucketReady(bucket, check) {
  if (!bucketChecks.has(bucket)) {
    bucketChecks.set(
      bucket,
      check().catch((error) => {
        bucketChecks.delete(bucket);
        throw error;
      })
    );
  }
  return bucketChecks.get(bucket);
}

const queues = new Map();

/** Runs changes of the same file one after another, so that two at once do not undo each other. */
export function inTurn(name, change) {
  const result = (queues.get(name) || Promise.resolve()).then(change);
  const settled = result.then(() => {}, () => {});
  queues.set(name, settled);
  void settled.then(() => {
    if (queues.get(name) === settled) queues.delete(name);
  });
  return result;
}

/** Persist a JSON object to a private Supabase Storage path. Read it back with readStorageJson, see there. */
export async function writeStorageJson(bucket, path, data, admin = getSupabaseAdmin()) {
  const payload = typeof data === "string" ? data : JSON.stringify(data, null, 2);
  const { error } = await admin.storage.from(bucket).upload(path, Buffer.from(payload, "utf8"), {
    contentType: "application/json",
    upsert: true,
    cacheControl: "0",
  });
  if (error) throw error;
  rememberFile(`${bucket}/${path}`, payload);
  return true;
}

/** The text of a file, or null when it does not exist. */
async function downloadText(files, path) {
  const { data, error } = await files.download(path);
  if (!error) return data.text();
  if (/not found|does not exist|404/i.test(error.message || "")) return null;
  throw error;
}

/** MD5 of the content stored right now, or "" when unknown. Listings come from the database, never from the CDN. */
async function readStoredHash(files, path) {
  const slash = path.lastIndexOf("/");
  const name = path.slice(slash + 1);
  const { data, error } = await files.list(slash < 0 ? "" : path.slice(0, slash), { search: name, limit: 100 });
  if (error) return "";
  const hash = String((data || []).find((entry) => entry.name === name)?.metadata?.eTag || "").replace(/"/g, "");
  return /^[0-9a-f]{32}$/i.test(hash) ? hash.toLowerCase() : "";
}

/** Reads through a copy: its path is new, so the CDN cannot have old content for it. */
async function readThroughCopy(files, path) {
  const copy = `${FRESH_READS_FOLDER}/${randomUUID()}.json`;
  const { error } = await files.copy(path, copy);
  if (error) throw new Error("Could not read the latest saved data. Try again in a moment.");
  try {
    return await downloadText(files, copy);
  } finally {
    await files.remove([copy]).catch(() => {});
  }
}

/**
 * The JSON object as it is stored right now, or null when there is none. The storage CDN sometimes keeps serving the old
 * content of an overwritten path, and saving on top of such a copy would undo the change before. The checksum shows it.
 */
export async function readStorageJson(bucket, path, admin = getSupabaseAdmin()) {
  const files = admin.storage.from(bucket);
  const key = `${bucket}/${path}`;
  const known = knownFiles.get(key);
  let hash = known ? await readStoredHash(files, path) : "";
  let text = known?.text;
  if (!known || known.hash !== hash) {
    let served;
    [served, hash] = await Promise.all([downloadText(files, path), hash || readStoredHash(files, path)]);
    const isOld = Boolean(hash) && (served == null || md5(served) !== hash);
    text = isOld ? await readThroughCopy(files, path) : served;
    if (text != null) rememberFile(key, text);
  }
  try {
    return JSON.parse(text || "null");
  } catch {
    return null;
  }
}
