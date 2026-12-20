import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { isMainAdminDiscordId, requireAdmin } from "../../../../lib/admin-auth";
import { assertPermission } from "../../../../lib/panel-permissions";
import { getSupabaseAdmin } from "../../../../lib/supabase-admin";
import { getCurrentLoader } from "../../../../lib/loader-binary";

// Bucket that holds the uploaded Loader.exe builds. Private: admins only,
// served through signed download URLs when needed.
const LOADER_BUCKET = "loader-binaries";

// Hard caps so a bad upload cannot exhaust the API process.
const MAX_BYTES = 50 * 1024 * 1024;    // 50 MiB
const VERSION_RE = /MAIN_LOADER_VERSION=(0x[0-9A-Fa-f]{1,32})=END/;

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// The sibling `<object>.json` manifest must be allowed too — without
// application/json here Supabase rejects the manifest upload and the
// version / sha256 / uploader metadata is lost.
const ALLOWED_MIME_TYPES = [
  "application/octet-stream",
  "application/x-msdownload",
  "application/vnd.microsoft.portable-executable",
  "application/json",
];

async function ensureBucket(admin) {
  const { data: buckets } = await admin.storage.listBuckets();
  const bucket = (buckets || []).find((item) => item.name === LOADER_BUCKET);
  if (bucket) {
    // Buckets created by older code only allowed the .exe MIME types; widen
    // them so manifests can be stored.
    const allowed = Array.isArray(bucket.allowed_mime_types) ? bucket.allowed_mime_types : [];
    if (allowed.length && !allowed.includes("application/json")) {
      const { error } = await admin.storage.updateBucket(LOADER_BUCKET, {
        public: false,
        fileSizeLimit: MAX_BYTES,
        allowedMimeTypes: Array.from(new Set([...allowed, ...ALLOWED_MIME_TYPES])),
      });
      if (error) throw error;
    }
    return;
  }

  const { error } = await admin.storage.createBucket(LOADER_BUCKET, {
    public: false,
    fileSizeLimit: MAX_BYTES,
    allowedMimeTypes: ALLOWED_MIME_TYPES,
  });
  if (error && !/already exists/i.test(error.message || "")) throw error;
}

// Recover the original filename from `<ts>_<sha16>_<name>` object keys.
function filenameFromObjectName(objectName) {
  const match = /^\d{8}T\d{6}Z_[0-9a-f]{16}_(.+)$/i.exec(objectName || "");
  return match ? match[1] : objectName;
}

async function writeManifest(admin, objectName, manifest) {
  return admin.storage
    .from(LOADER_BUCKET)
    .upload(`${objectName}.json`, Buffer.from(JSON.stringify(manifest, null, 2)), {
      contentType: "application/json",
      upsert: true,
    });
}

// For binaries uploaded while manifests were being rejected: rebuild the
// manifest from the binary itself (sha256 + embedded version) and store it so
// later reads are cheap. The uploader cannot be recovered.
async function rebuildManifest(admin, entry) {
  const dl = await admin.storage.from(LOADER_BUCKET).download(entry.name);
  if (dl.error || !dl.data) return null;
  const bytes = Buffer.from(await dl.data.arrayBuffer());
  const manifest = {
    filename: filenameFromObjectName(entry.name),
    storage_path: entry.name,
    size_bytes: bytes.byteLength,
    sha256: sha256Hex(bytes),
    loader_version: extractLoaderVersion(bytes),
    uploaded_at: entry.created_at || null,
    uploader: null,
  };
  await writeManifest(admin, entry.name, manifest).catch(() => null);
  return manifest;
}

// Scan the raw .exe bytes for the discovery marker emitted by
// MAIN-LOADER/src/core/version.cpp. The marker is a single contiguous ASCII
// literal in a data section, so a plain substring scan is enough; we do not
// need to parse PE sections. Returns null when nothing matches — that still
// counts as a successful upload, just with an unknown version.
function extractLoaderVersion(bytes) {
  const probe = Buffer.from(bytes).toString("latin1");
  const match = probe.match(VERSION_RE);
  return match ? match[1] : null;
}

function sha256Hex(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

// Storage object key: `<yyyyMMddTHHmmssZ>_<sha16>_<origname>`. Collision-proof
// (sha16) and sortable (timestamp prefix), so `storage.list()` with
// `sortBy: created_at desc` yields a usable history view.
function buildObjectName(originalName, sha256, uploadedAt) {
  const ts = uploadedAt
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d+Z$/, "Z");
  const sha16 = sha256.slice(0, 16);
  const safe = (originalName || "Loader.exe").replace(/[^A-Za-z0-9._-]+/g, "_").slice(0, 64);
  return `${ts}_${sha16}_${safe}`;
}

export async function POST(request) {
  try {
    const auth = await requireAdmin(request);
    if (auth.error) return auth.error;

    // Publishing a loader build is reserved for the main administrator; other
    // admins/staff can only view the current loader and download it.
    if (!isMainAdminDiscordId(auth.discord?.discordUserId)) {
      return NextResponse.json(
        { error: "Only the main administrator can upload the loader.", allowed: false },
        { status: 403 }
      );
    }

    const contentType = String(request.headers.get("content-type") || "");

    // Two accepted shapes. The browser's FormData path is the usual one, but
    // some proxies (Cloudflare, dev-time rewrites) strip the boundary header
    // or re-wrap the body in a way that trips `Request.formData()`. The raw
    // binary path lets the client fall back by sending the bytes as the body
    // with Content-Type: application/octet-stream and the filename in an
    // X-Loader-Filename header.
    let bytes;
    let originalName;
    if (/^multipart\/form-data/i.test(contentType)) {
      let form;
      try {
        form = await request.formData();
      } catch (error) {
        return NextResponse.json(
          { error: `multipart parse failed: ${error?.message || String(error)} (content-type was "${contentType}")` },
          { status: 400 }
        );
      }
      const file = form.get("file");
      if (!file || typeof file === "string") {
        return NextResponse.json({ error: "Missing `file` part in multipart body." }, { status: 400 });
      }
      bytes = Buffer.from(await file.arrayBuffer());
      originalName = String(file.name || "Loader.exe");
    } else if (/application\/octet-stream|msdownload|portable-executable/i.test(contentType)) {
      const buf = await request.arrayBuffer().catch(() => null);
      if (!buf) {
        return NextResponse.json({ error: `Failed to read raw binary body (content-type "${contentType}").` }, { status: 400 });
      }
      bytes = Buffer.from(buf);
      // Client sends the name URI-encoded (headers are Latin-1 only).
      const rawName = String(request.headers.get("x-loader-filename") || "Loader.exe");
      try {
        originalName = decodeURIComponent(rawName);
      } catch {
        originalName = rawName;
      }
    } else {
      return NextResponse.json(
        {
          error: `Unsupported Content-Type "${contentType}". Expected multipart/form-data or application/octet-stream.`,
        },
        { status: 415 }
      );
    }

    const size = bytes.byteLength;
    if (!size) {
      return NextResponse.json({ error: "Empty file." }, { status: 400 });
    }
    if (size > MAX_BYTES) {
      return NextResponse.json({ error: `File exceeds ${MAX_BYTES} bytes (got ${size}).` }, { status: 413 });
    }
    // The panel sends the real file size; fewer bytes means the body was cut on the way (e.g. a proxy or
    // middleware body limit). Never store a truncated loader.
    const expectedSize = Number(request.headers.get("x-loader-size") || 0);
    if (expectedSize > 0 && expectedSize !== size) {
      return NextResponse.json(
        {
          error: `Upload was cut off: received ${size} of ${expectedSize} bytes. A server or proxy body-size limit is too low.`,
        },
        { status: 413 }
      );
    }
    const sha256 = sha256Hex(bytes);
    const loaderVersion = extractLoaderVersion(bytes);
    const uploadedAt = new Date();
    const objectName = buildObjectName(originalName, sha256, uploadedAt);

    const admin = getSupabaseAdmin();
    await ensureBucket(admin);

    const uploader = {
      discord_user_id: auth.discord?.discordUserId || "",
      discord_username: auth.discord?.discordUsername || auth.discord?.username || "",
      auth_user_id: auth.user?.id || "",
      actor: auth.actor || "admin",
    };

    const upload = await admin.storage.from(LOADER_BUCKET).upload(objectName, bytes, {
      contentType: "application/vnd.microsoft.portable-executable",
      upsert: false,
      // Supabase storage honors a limited metadata set; keep what it does
      // accept so `list()` surfaces it later.
      cacheControl: "no-cache",
      duplex: "half",
    });

    if (upload.error) {
      return NextResponse.json({ error: upload.error.message || String(upload.error) }, { status: 500 });
    }

    // Attach the full metadata as a sibling JSON object so history reads
    // don't need an extra DB table. The pair (<object>, <object>.json) shares
    // a prefix and stays co-located.
    const manifest = {
      filename: originalName,
      storage_path: objectName,
      size_bytes: size,
      sha256,
      loader_version: loaderVersion,
      uploaded_at: uploadedAt.toISOString(),
      uploader,
    };
    const manifestUpload = await writeManifest(admin, objectName, manifest);
    if (manifestUpload.error) {
      return NextResponse.json({
        ok: true,
        ...manifest,
        warning: `Binary stored, but metadata manifest failed: ${manifestUpload.error.message || manifestUpload.error}`,
      });
    }

    return NextResponse.json({ ok: true, ...manifest });
  } catch (error) {
    return NextResponse.json({ error: error?.message || String(error) }, { status: 500 });
  }
}

// Returns the most-recent N uploads (default 25) with full parsed metadata.
// Reads the sibling .json manifests written by POST; a binary without a
// manifest is still surfaced with the fields we can derive from storage.
export async function GET(request) {
  try {
    const auth = await requireAdmin(request);
    if (auth.error) return auth.error;

    const denied = assertPermission(auth.permissions, "apps.view");
    if (denied) return denied;

    const url = new URL(request.url);
    const limit = Math.max(1, Math.min(100, Number(url.searchParams.get("limit") || 25) || 25));

    const admin = getSupabaseAdmin();
    await ensureBucket(admin);

    // ?download=1 → short-lived signed URL of the current loader, for the panel's "Download current".
    if (url.searchParams.get("download") === "1") {
      const current = await getCurrentLoader(admin);
      if (!current) return NextResponse.json({ error: "No loader binary has been uploaded yet." }, { status: 404 });
      const signed = await admin.storage
        .from(LOADER_BUCKET)
        .createSignedUrl(current.entry.name, 60, { download: current.filename });
      if (signed.error || !signed.data?.signedUrl) {
        return NextResponse.json({ error: signed.error?.message || "Could not sign download URL." }, { status: 500 });
      }
      return NextResponse.json({ ok: true, url: signed.data.signedUrl, filename: current.filename });
    }

    const { data: entries, error: listError } = await admin.storage
      .from(LOADER_BUCKET)
      .list("", { limit: limit * 2, sortBy: { column: "created_at", order: "desc" } });
    if (listError) throw listError;

    const binaries = (entries || []).filter((entry) => !entry.name.endsWith(".json"));
    const manifestNames = new Set(
      (entries || []).filter((entry) => entry.name.endsWith(".json")).map((entry) => entry.name)
    );

    const items = [];
    for (const entry of binaries.slice(0, limit)) {
      let manifest = null;
      if (manifestNames.has(`${entry.name}.json`)) {
        const dl = await admin.storage.from(LOADER_BUCKET).download(`${entry.name}.json`);
        if (!dl.error && dl.data) {
          try {
            manifest = JSON.parse(await dl.data.text());
          } catch {
            manifest = null;
          }
        }
      }
      if (!manifest) {
        manifest = await rebuildManifest(admin, entry).catch(() => null);
      }
      items.push({
        storage_path: entry.name,
        filename: manifest?.filename || filenameFromObjectName(entry.name),
        size_bytes: manifest?.size_bytes ?? entry.metadata?.size ?? null,
        sha256: manifest?.sha256 || null,
        loader_version: manifest?.loader_version || null,
        uploaded_at: manifest?.uploaded_at || entry.created_at || null,
        uploader: manifest?.uploader || null,
      });
    }

    return NextResponse.json({ ok: true, items });
  } catch (error) {
    return NextResponse.json({ error: error?.message || String(error) }, { status: 500 });
  }
}
