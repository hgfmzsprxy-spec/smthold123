/** Shared community / support invite used across site + panels. */
export const DISCORD_INVITE_URL = "https://discord.gg/phantom-cheats";

const DEFAULT_STATIC_EMBED_COLOR = "#4baf72";

export const DEFAULT_DISCORD_EMBED_LABELS = {
  embed_title: "Announcement!",
  label_title: "Title",
  label_tags: "Tag(s)",
  label_description: "Description",
  footer_text: "Notification",
};

export const DEFAULT_DISCORD_EMBED_EMOJIS = {
  emoji_title: { id: "1536345263688654969", name: "product", animated: false },
  emoji_tags: { id: "1536345844050174124", name: "tags", animated: false },
  emoji_description: { id: "1536346274247217182", name: "description", animated: false },
};

function clipEmbedLabel(value, max) {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

/** Free-form message content (keeps line breaks; Discord content limit). */
function clipEmbedAdditionalText(value, max = 2000) {
  return String(value ?? "").slice(0, max);
}

function sanitizeEmojiName(value, fallback = "emoji") {
  const name = String(value || "")
    .trim()
    .replace(/[^a-zA-Z0-9_]/g, "")
    .slice(0, 32);
  return name.length >= 2 ? name : fallback;
}

/** Accept bare snowflake, <:name:id>, <a:name:id>, or Discord CDN URL. */
export function parseDiscordEmojiRef(value, fallback = DEFAULT_DISCORD_EMBED_EMOJIS.emoji_title) {
  const base = {
    id: String(fallback?.id || DEFAULT_DISCORD_EMBED_EMOJIS.emoji_title.id),
    name: sanitizeEmojiName(fallback?.name, "emoji"),
    animated: Boolean(fallback?.animated),
  };
  const raw = String(value ?? "").trim();
  if (!raw) return base;

  const markup = raw.match(/^<(a?):([a-zA-Z0-9_]{2,32}):(\d{15,22})>$/);
  if (markup) {
    return {
      id: markup[3],
      name: sanitizeEmojiName(markup[2], base.name),
      animated: markup[1] === "a",
    };
  }

  const cdn = raw.match(/cdn\.discordapp\.com\/emojis\/(\d{15,22})(?:\.(?:png|webp|gif))?/i);
  if (cdn) {
    return {
      id: cdn[1],
      name: base.name,
      animated: Boolean(base.animated) || /\.gif/i.test(raw),
    };
  }

  if (/^\d{15,22}$/.test(raw)) {
    return { id: raw, name: base.name, animated: base.animated };
  }

  return base;
}

export function resolveDiscordEmbedLabels(branding = null) {
  const brand = branding && typeof branding === "object" ? branding : {};
  return {
    embed_title:
      clipEmbedLabel(brand.embed_title ?? brand.embedTitle, 256) ||
      DEFAULT_DISCORD_EMBED_LABELS.embed_title,
    label_title:
      clipEmbedLabel(brand.label_title ?? brand.labelTitle, 80) ||
      DEFAULT_DISCORD_EMBED_LABELS.label_title,
    label_tags:
      clipEmbedLabel(brand.label_tags ?? brand.labelTags, 80) ||
      DEFAULT_DISCORD_EMBED_LABELS.label_tags,
    label_description:
      clipEmbedLabel(brand.label_description ?? brand.labelDescription, 80) ||
      DEFAULT_DISCORD_EMBED_LABELS.label_description,
    // Empty string is intentional (hide footer label + bullet); only default when unset.
    footer_text:
      brand.footer_text === undefined && brand.footerText === undefined
        ? DEFAULT_DISCORD_EMBED_LABELS.footer_text
        : clipEmbedLabel(brand.footer_text ?? brand.footerText ?? "", 204),
  };
}

export function resolveDiscordEmbedEmojis(branding = null) {
  const brand = branding && typeof branding === "object" ? branding : {};

  function resolveSlot(key, defaults) {
    const nested = brand[key] && typeof brand[key] === "object" ? brand[key] : null;
    const id = nested?.id ?? brand[`${key}_id`] ?? brand[`${key}Id`];
    const name = nested?.name ?? brand[`${key}_name`] ?? brand[`${key}Name`] ?? defaults.name;
    const animated = Boolean(
      nested?.animated ?? brand[`${key}_animated`] ?? brand[`${key}Animated`]
    );
    if (id == null || String(id).trim() === "") return { ...defaults };

    const raw = String(id).trim();
    // Keep partial snowflake drafts while typing in the UI.
    if (/^\d{1,22}$/.test(raw)) {
      return {
        id: raw,
        name: sanitizeEmojiName(name, defaults.name),
        animated,
      };
    }

    return parseDiscordEmojiRef(raw, defaults);
  }

  return {
    emoji_title: resolveSlot("emoji_title", DEFAULT_DISCORD_EMBED_EMOJIS.emoji_title),
    emoji_tags: resolveSlot("emoji_tags", DEFAULT_DISCORD_EMBED_EMOJIS.emoji_tags),
    emoji_description: resolveSlot(
      "emoji_description",
      DEFAULT_DISCORD_EMBED_EMOJIS.emoji_description
    ),
  };
}

export function normalizeDiscordNotificationBranding(raw) {
  const source = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  let color = String(source.custom_color || source.customColor || DEFAULT_STATIC_EMBED_COLOR).trim();
  if (!/^#([0-9a-fA-F]{6})$/i.test(color)) color = DEFAULT_STATIC_EMBED_COLOR;
  color = `#${color.replace(/^#/, "").toLowerCase()}`;

  let avatarUrl = String(source.avatar_url || source.avatarUrl || "").trim();
  if (avatarUrl && !/^https?:\/\/.+/i.test(avatarUrl)) avatarUrl = "";

  const displayName = String(source.display_name || source.displayName || "")
    .trim()
    .slice(0, 80);

  const labels = resolveDiscordEmbedLabels(source);
  const emojis = resolveDiscordEmbedEmojis(source);
  const additionalText = clipEmbedAdditionalText(
    source.additional_text ?? source.additionalText ?? ""
  );

  return {
    custom_color_enabled: Boolean(source.custom_color_enabled ?? source.customColorEnabled),
    custom_color: color,
    avatar_url: avatarUrl || null,
    display_name: displayName || null,
    embed_title: labels.embed_title,
    label_title: labels.label_title,
    label_tags: labels.label_tags,
    label_description: labels.label_description,
    footer_text: labels.footer_text,
    additional_text: additionalText,
    emoji_title_id: emojis.emoji_title.id,
    emoji_title_name: emojis.emoji_title.name,
    emoji_title_animated: emojis.emoji_title.animated,
    emoji_tags_id: emojis.emoji_tags.id,
    emoji_tags_name: emojis.emoji_tags.name,
    emoji_tags_animated: emojis.emoji_tags.animated,
    emoji_description_id: emojis.emoji_description.id,
    emoji_description_name: emojis.emoji_description.name,
    emoji_description_animated: emojis.emoji_description.animated,
  };
}

