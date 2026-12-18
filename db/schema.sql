-- Run once against the production database (Neon SQL editor or psql).
-- Idempotent: safe to run again.

-- Shareable reports. Nothing here identifies a visitor: no email, no company, no IP.
create table if not exists reports (
  id                text primary key,             -- 12 random base-62 characters
  created_at        timestamptz not null default now(),
  prices_checked_on date not null,                -- catalogue version the numbers came from
  workload          jsonb not null,               -- the validated input, to re-run if the engine changes
  report            jsonb not null                -- what the public page renders
);

-- People who asked us to get in touch. Points to a report; reports never point back.
create table if not exists leads (
  id            bigint generated always as identity primary key,
  created_at    timestamptz not null default now(),
  email         text not null check (length(email) <= 254),
  company       text check (length(company) <= 100),
  role          text,
  spend_band    text,
  intent        text not null check (intent in ('consultation', 'price_alert', 'report')),
  report_id     text references reports (id) on delete set null,
  email_sent_at timestamptz                       -- null: not sent (no provider configured, or it failed)
);

create index if not exists leads_email_idx on leads (email);
create index if not exists leads_created_at_idx on leads (created_at desc);
