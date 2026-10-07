alter table freelancer_profiles
  add column if not exists job_match_email_opt_in boolean not null default true;
