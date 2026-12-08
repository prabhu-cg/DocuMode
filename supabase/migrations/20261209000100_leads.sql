-- Waitlist sign-ups and contact messages from the public website.
-- Written only by the server (service role). No client role may read or write them.

create table public.waitlist_entries (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and char_length(email) between 3 and 320),
  source text not null check (source ~ '^[a-z-]{1,40}$'),
  created_at timestamptz not null default now()
);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 320),
  topic text not null check (topic in ('general', 'early-access', 'pricing', 'integrations')),
  message text not null check (char_length(message) between 10 and 4000),
  -- Hash of address and message, so a repeated submission is stored once.
  fingerprint text not null unique check (fingerprint ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now()
);
create index contact_messages_created_idx on public.contact_messages (created_at desc);

alter table public.waitlist_entries enable row level security;
alter table public.contact_messages enable row level security;
revoke all on public.waitlist_entries, public.contact_messages from anon, authenticated;
