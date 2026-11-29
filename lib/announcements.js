import { randomUUID } from "crypto";
import { writeStorageJson } from "./storage-json";

// Site-wide announcements live next to the changelog store, in their own file.
const ANNOUNCEMENTS_BUCKET = "application-changelogs";
const ANNOUNCEMENTS_PATH = "site/announcements.json";
export const ANNOUNCEMENT_MAX_LENGTH = 1000;
export const ANNOUNCEMENT_TITLE_MAX_LENGTH = 120;

function isStoredAnnouncement(item) {
  return Boolean(item && typeof item === "object" && String(item.id || "").trim() && typeof item.body === "string");
}

// Reads the file through a fresh signed URL (direct download() can serve an older copy after an overwrite).
async function readAnnouncementsFile(admin) {
  const { data: signed, error } = await admin.storage.from(ANNOUNCEMENTS_BUCKET).createSignedUrl(ANNOUNCEMENTS_PATH, 60);
  if (error || !signed?.signedUrl) return null;

  const response = await fetch(`${signed.signedUrl}&t=${Date.now()}`, { cache: "no-store" });
  if (!response.ok) return null;
  return JSON.parse((await response.text()) || "{}");
}

export async function readAnnouncements(admin) {
  const parsed = await readAnnouncementsFile(admin).catch(() => null);
  const items = Array.isArray(parsed?.items) ? parsed.items.filter(isStoredAnnouncement) : [];
  return items.sort((a, b) => Date.parse(b.created_at || 0) - Date.parse(a.created_at || 0));
}

export async function writeAnnouncements(items, admin) {
  await writeStorageJson(ANNOUNCEMENTS_BUCKET, ANNOUNCEMENTS_PATH, { items }, admin);
  return items;
}

// Optional headline: one line, trimmed, capped.
export function normalizeAnnouncementTitle(value) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, ANNOUNCEMENT_TITLE_MAX_LENGTH);
}

export function normalizeAnnouncementBody(value) {
  return String(value || "").replace(/\r\n/g, "\n").trim();
}

// Public author of an announcement: the sender's Discord name and avatar.
// The profile's username can fall back to the e-mail address, which must never be shown publicly.
export function buildAnnouncementAuthor(discord) {
  const username = String(discord?.username || "").trim();
  const email = String(discord?.email || "").trim();
  const safeName = username && username !== "-" && username !== email && !username.includes("@") ? username : "Admin";
  const avatarUrl = /^https:\/\//i.test(String(discord?.avatarUrl || "")) ? String(discord.avatarUrl) : "";
  // Discord profile link: only when the account id is a real snowflake (digits only).
  const discordUserId = String(discord?.discordUserId || "").trim();
  const profileUrl = /^\d{17,20}$/.test(discordUserId) ? `https://discord.com/users/${discordUserId}` : "";
  return { username: safeName, avatarUrl, profileUrl };
}

// ---- Attachments (screenshots) ----
// Files live in their own private bucket with image-only MIME types. Links are signed on every read.
const ATTACHMENT_BUCKET = "announcement-attachments";
export const ATTACHMENT_MAX_BYTES = 5 * 1024 * 1024;
export const ATTACHMENT_MAX_PER_ANNOUNCEMENT = 6;
const ATTACHMENT_EXTENSIONS = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};
const ATTACHMENT_URL_TTL_SECONDS = 60 * 60;

export const ATTACHMENT_VISIBILITIES = ["visible", "hidden"];

async function ensureAttachmentBucket(admin) {
  const settings = {
    public: false,
    fileSizeLimit: ATTACHMENT_MAX_BYTES,
    allowedMimeTypes: Object.keys(ATTACHMENT_EXTENSIONS),
  };
  const { data: buckets } = await admin.storage.listBuckets();
  if ((buckets || []).some((bucket) => bucket.name === ATTACHMENT_BUCKET)) {
    // The bucket may have been created with an older limit; keep its settings in sync.
    const { error: updateError } = await admin.storage.updateBucket(ATTACHMENT_BUCKET, settings);
    if (updateError) throw updateError;
    return;
  }

  const { error } = await admin.storage.createBucket(ATTACHMENT_BUCKET, settings);
  if (error && !/already exists/i.test(error.message || "")) throw error;
}

export function validateAttachmentFile(file) {
  if (!file || typeof file.arrayBuffer !== "function") return "Choose an image file.";
  if (!ATTACHMENT_EXTENSIONS[file.type]) return "Only PNG, JPEG, WEBP or GIF images are allowed.";
  if (!file.size || file.size > ATTACHMENT_MAX_BYTES) return "Image must be between 1 byte and 5 MB.";
  return "";
}

export async function uploadAnnouncementAttachment(admin, announcementId, file, visibility) {
  await ensureAttachmentBucket(admin);

  const id = randomUUID();
  const path = `${announcementId}/${id}.${ATTACHMENT_EXTENSIONS[file.type]}`;
  const { error } = await admin.storage
    .from(ATTACHMENT_BUCKET)
    .upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type, upsert: false });
  if (error) throw error;

  return {
    id,
    path,
    name: String(file.name || "screenshot").replace(/[^\w.\- ]+/g, "_").slice(0, 120),
    mime: file.type,
    size: file.size,
    visibility: ATTACHMENT_VISIBILITIES.includes(visibility) ? visibility : "hidden",
    created_at: new Date().toISOString(),
  };
}

export async function removeAnnouncementAttachmentFile(admin, path) {
  await ensureAttachmentBucket(admin);
  const { error } = await admin.storage.from(ATTACHMENT_BUCKET).remove([path]);
  if (error) throw error;
}

// Public view of attachments: no storage paths, only short-lived signed links.
export async function publicAnnouncementAttachments(admin, attachments) {
  const list = Array.isArray(attachments) ? attachments : [];
  return Promise.all(
    list.map(async (attachment) => {
      const { data } = await admin.storage
        .from(ATTACHMENT_BUCKET)
        .createSignedUrl(attachment.path, ATTACHMENT_URL_TTL_SECONDS)
        .catch(() => ({ data: null }));
      return {
        id: attachment.id,
        name: attachment.name,
        visibility: attachment.visibility,
        url: data?.signedUrl || "",
      };
    })
  );
}

// Older announcements were saved without a profile link. Their avatar URL still carries the Discord user id,
// so the link can be rebuilt when they are read.
export function withAuthorProfile(author) {
  if (!author || author.profileUrl) return author;
  const match = String(author.avatarUrl || "").match(/cdn\.discordapp\.com\/avatars\/(\d{17,20})\//);
  return match ? { ...author, profileUrl: `https://discord.com/users/${match[1]}` } : author;
}
