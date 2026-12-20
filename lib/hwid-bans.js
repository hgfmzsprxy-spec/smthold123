import { getSupabaseAdmin } from "./supabase-admin";

const TABLE = "hwid_bans";
const MAX_HWID_BANS = 2000;

export function normalizeHwidBan(row) {
  if (!row || typeof row !== "object") return null;
  const hwid = String(row.hwid || "").trim();
  if (!hwid) return null;
  return {
    hwid,
    reason: String(row.reason || "").trim(),
    type: String(row.type || "").trim(),
    discord_user_id: String(row.discord_user_id || row.discordUserId || "").trim(),
    discord_username: String(row.discord_username || row.discordUsername || "").trim(),
    created_at: String(row.created_at || row.createdAt || "").trim() || new Date().toISOString(),
  };
}

export async function readHwidBans(admin = getSupabaseAdmin()) {
  const { data, error } = await admin
    .from(TABLE)
    .select("hwid, reason, type, discord_user_id, discord_username, created_at")
    .order("created_at", { ascending: false })
    .limit(MAX_HWID_BANS);
  if (error) throw error;
  return (data || []).map(normalizeHwidBan).filter(Boolean);
}

/** For loader-login enforcement: which of these HWIDs are banned (a Set). */
export async function readBannedHwidSet(hwids, admin = getSupabaseAdmin()) {
  const list = (Array.isArray(hwids) ? hwids : [])
    .map((value) => String(value || "").trim())
    .filter(Boolean);
  if (!list.length) return new Set();
  const { data, error } = await admin.from(TABLE).select("hwid").in("hwid", Array.from(new Set(list)));
  if (error) throw error;
  return new Set((data || []).map((row) => String(row.hwid || "").trim()).filter(Boolean));
}

export async function isHwidBanned(hwid, admin = getSupabaseAdmin()) {
  const id = String(hwid || "").trim();
  if (!id) return false;
  const { data, error } = await admin.from(TABLE).select("hwid").eq("hwid", id).maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

export async function banHwid(
  { hwid, reason = "", type = "", discord_user_id = "", discord_username = "" } = {},
  admin = getSupabaseAdmin()
) {
  const id = String(hwid || "").trim();
  if (!id) throw new Error("hwid is required.");
  const row = {
    hwid: id,
    reason: String(reason || "").trim().slice(0, 1024),
    type: String(type || "").trim().slice(0, 64),
    discord_user_id: String(discord_user_id || "").trim().slice(0, 64),
    discord_username: String(discord_username || "").trim().slice(0, 128),
  };
  // Upsert so a repeat detection refreshes the reason instead of erroring on the PK.
  const { error } = await admin.from(TABLE).upsert(row, { onConflict: "hwid" });
  if (error) throw error;
  return { hwid: id };
}

export async function unbanHwid(hwid, admin = getSupabaseAdmin()) {
  const id = String(hwid || "").trim();
  if (!id) throw new Error("hwid is required.");
  const { error } = await admin.from(TABLE).delete().eq("hwid", id);
  if (error) throw error;
  return { hwid: id };
}
