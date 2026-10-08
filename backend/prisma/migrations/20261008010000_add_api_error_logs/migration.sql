create table if not exists api_error_logs (
  id uuid primary key default gen_random_uuid(),
  level varchar(50) not null default 'error',
  message text not null,
  code varchar(100),
  status_code integer,
  method varchar(20),
  path varchar(1000),
  user_id uuid,
  request_id varchar(100),
  stack text,
  metadata jsonb,
  created_at timestamptz(6) not null default now()
);

create index if not exists api_error_logs_created_at_idx
  on api_error_logs(created_at);

create index if not exists api_error_logs_level_created_at_idx
  on api_error_logs(level, created_at);
