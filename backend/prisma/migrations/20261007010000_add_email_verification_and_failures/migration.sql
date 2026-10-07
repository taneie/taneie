create table if not exists pending_registrations (
  id uuid primary key default gen_random_uuid(),
  email varchar(1000) not null,
  email_hash varchar(128) not null unique,
  password_hash varchar(255) not null,
  policy_version varchar(50) not null,
  ip_address varchar(1000),
  user_agent varchar(1000),
  token_hash varchar(128) not null unique,
  expires_at timestamptz(6) not null,
  used_at timestamptz(6),
  created_at timestamptz(6) not null default now(),
  updated_at timestamptz(6) not null default now()
);

create index if not exists idx_pending_registrations_expires_at
  on pending_registrations(expires_at);

create table if not exists email_delivery_failures (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references users(id) on delete cascade,
  event varchar(100) not null,
  email varchar(1000) not null,
  error_message text,
  failed_at timestamptz(6) not null default now()
);

create index if not exists idx_email_delivery_failures_failed_at
  on email_delivery_failures(failed_at);
