alter table freelancer_profiles
  add column job_access_notified_at timestamptz;

create table unread_chat_email_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  notification_date date not null,
  status varchar(50) not null,
  unread_count integer not null default 0,
  error_message text,
  created_at timestamptz not null default now()
);

create unique index unread_chat_email_logs_user_id_notification_date_key
  on unread_chat_email_logs(user_id, notification_date);

create index unread_chat_email_logs_notification_date_idx
  on unread_chat_email_logs(notification_date);
