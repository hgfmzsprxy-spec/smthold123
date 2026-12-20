-- Loader runtime-protection "threat" logs + HWID bans.
--
-- Written when the loader's self-protection layer (MAIN-LOADER/src/core/protection.cpp)
-- detects a debugger, analysis tool, ntdll hook, code tamper, or VM/sandbox, just
-- before it terminates. The loader POSTs to /api/loader-threat-logs, which inserts
-- here with the service role, uploads the monitor screenshots, and bans the HWID.
-- The admin dashboard reads them in the Threat Logs tab and can unban a HWID.
--
-- Inserts and reads both go through server routes using the service role, so no anon
-- RLS policy is needed (and these tables are not writable with the public anon key).

create table if not exists public.loader_threat_logs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  type text not null default '',
  detail text not null default '',
  hwid text not null default '',
  discord_user_id text not null default '',
  discord_username text not null default '',
  license text not null default '',
  session_id text not null default '',
  os text not null default '',
  loader_version text not null default '',
  screenshots jsonb not null default '[]'::jsonb
);

alter table public.loader_threat_logs
  add column if not exists screenshots jsonb not null default '[]'::jsonb;

create index if not exists loader_threat_logs_created_at_idx
  on public.loader_threat_logs (created_at desc);
create index if not exists loader_threat_logs_type_idx
  on public.loader_threat_logs (type);
create index if not exists loader_threat_logs_discord_user_id_idx
  on public.loader_threat_logs (discord_user_id);

alter table public.loader_threat_logs enable row level security;

-- Machine (HWID) ban list. A banned HWID gets no usable licenses at loader login,
-- so the whole machine is locked out of every product until an admin unbans it.
create table if not exists public.hwid_bans (
  hwid text primary key,
  reason text not null default '',
  type text not null default '',
  discord_user_id text not null default '',
  discord_username text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists hwid_bans_created_at_idx on public.hwid_bans (created_at desc);

alter table public.hwid_bans enable row level security;

-- Screenshot storage (private). Uploaded by the server with the service role; the
-- admin API serves them via short-lived signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'threat-screenshots',
  'threat-screenshots',
  false,
  15728640,
  array['image/jpeg', 'image/jpg', 'image/png']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- No anon storage policies: uploads and signed reads use the service role.
