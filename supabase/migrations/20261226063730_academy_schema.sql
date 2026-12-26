-- Shob kichu "academy" schema-r bhitore. Onno schema/table-e kono change nai.
-- Ei schema Supabase-er public Data API-te expose kora hoy na.
create schema if not exists academy;

-- App ei limited role diye connect kore. Password "npm run setup" set kore.
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'academy_app') then
    create role academy_app nologin noinherit;
  end if;
end $$;
alter role academy_app set search_path = academy;
alter role academy_app set statement_timeout = '15s';

create table academy.site_content (
  id text primary key,
  data jsonb not null,
  version integer not null default 1,
  updated_at timestamptz not null default now()
);

create table academy.settings (
  name text primary key,
  value text not null, -- AES-256-GCM encrypted
  updated_at timestamptz not null default now()
);

create table academy.leads (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 2 and 100),
  phone text not null unique check (phone ~ '^01[3-9][0-9]{8}$'),
  email text not null check (char_length(email) <= 254),
  submit_count integer not null default 1,
  contacted boolean not null default false,
  created_at timestamptz not null default now(),
  last_submitted_at timestamptz not null default now()
);
create index leads_created_at_idx on academy.leads (created_at desc, id desc);

-- Better Auth (sudhu admin login)
create table academy."user" ("id" text not null primary key, "name" text not null, "email" text not null unique, "emailVerified" boolean not null, "image" text, "createdAt" timestamptz default current_timestamp not null, "updatedAt" timestamptz default current_timestamp not null, "twoFactorEnabled" boolean);
create table academy."session" ("id" text not null primary key, "expiresAt" timestamptz not null, "token" text not null unique, "createdAt" timestamptz default current_timestamp not null, "updatedAt" timestamptz not null, "ipAddress" text, "userAgent" text, "userId" text not null references academy."user" ("id") on delete cascade);
create table academy."account" ("id" text not null primary key, "accountId" text not null, "providerId" text not null, "userId" text not null references academy."user" ("id") on delete cascade, "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" timestamptz, "refreshTokenExpiresAt" timestamptz, "scope" text, "password" text, "createdAt" timestamptz default current_timestamp not null, "updatedAt" timestamptz not null);
create table academy."verification" ("id" text not null primary key, "identifier" text not null, "value" text not null, "expiresAt" timestamptz not null, "createdAt" timestamptz default current_timestamp not null, "updatedAt" timestamptz default current_timestamp not null);
create table academy."twoFactor" ("id" text not null primary key, "secret" text not null, "backupCodes" text not null, "userId" text not null references academy."user" ("id") on delete cascade, "verified" boolean, "failedVerificationCount" integer, "lockedUntil" timestamptz);
create table academy."rateLimit" ("id" text not null primary key, "key" text not null unique, "count" integer not null, "lastRequest" bigint not null);
create index "session_userId_idx" on academy."session" ("userId");
create index "account_userId_idx" on academy."account" ("userId");
create index "verification_identifier_idx" on academy."verification" ("identifier");
create index "twoFactor_secret_idx" on academy."twoFactor" ("secret");
create index "twoFactor_userId_idx" on academy."twoFactor" ("userId");

-- RLS shob table-e on; policy sudhu app role-er jonno. anon/authenticated kichui pabe na.
revoke all on schema academy from public;
grant usage on schema academy to academy_app;
grant select, insert, update, delete on all tables in schema academy to academy_app;

do $$
declare t text;
begin
  foreach t in array array['site_content','settings','leads','user','session','account','verification','twoFactor','rateLimit'] loop
    execute format('alter table academy.%I enable row level security', t);
    execute format('create policy app_only on academy.%I for all to academy_app using (true) with check (true)', t);
  end loop;
end $$;
