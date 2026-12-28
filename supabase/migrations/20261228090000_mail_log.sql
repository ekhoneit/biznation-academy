-- Kake kokhon email pathano hoyeche ar ke email bondho koreche. Onno kono table bodlay na.
create table if not exists academy.mail_log (
  email text primary key check (char_length(email) <= 254),
  sent_at timestamptz,
  batch uuid,
  off_at timestamptz
);
alter table academy.mail_log enable row level security;
drop policy if exists app_only on academy.mail_log;
create policy app_only on academy.mail_log for all to academy_app using (true) with check (true);
grant select, insert, update, delete on academy.mail_log to academy_app;
