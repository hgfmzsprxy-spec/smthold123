/** What the site shows about a signed-in user. For display only: people can edit parts of it. */
export function readProfile(user) {
  const meta = user.user_metadata || {};
  const discord = (user.identities || []).find((identity) => identity?.provider === "discord")?.identity_data || {};
  const name = meta.full_name || meta.name || user.email || "Discord user";
  return {
    name,
    handle: String(discord.name || meta.name || name).replace(/#0$/, ""),
    avatar: meta.avatar_url || "",
    email: user.email || "",
    discordId: discord.provider_id || discord.sub || "",
    since: user.created_at || "",
  };
}
