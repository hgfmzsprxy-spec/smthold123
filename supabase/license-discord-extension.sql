-- Discord "Extend License" (discord-bot /vouch-system).
-- Run once in the Supabase SQL Editor before the bot is restarted with this feature.
--
--   discord_extension_ms: total time (in milliseconds) added to the license through Discord.
--                         /admin shows it as "(+12H REP)" next to Expires.
--   discord_extended_at:  set once when the extension is applied. A license that already has it
--                         cannot be extended through Discord again.

alter table public.licenses
  add column if not exists discord_extension_ms bigint;

alter table public.licenses
  add column if not exists discord_extended_at timestamptz;
