create table if not exists google_accounts (
  subject text primary key,
  uid text unique not null references users(id) on delete cascade,
  linked_at timestamptz not null default now()
);
create table if not exists google_flows (
  state_digest text primary key,
  browser_digest text not null,
  session_digest text not null,
  nonce text not null,
  intent text not null check (intent in ('login','register','link')),
  link_uid text references users(id) on delete cascade,
  expires bigint not null,
  check ((intent='link')=(link_uid is not null))
);
create index if not exists google_flows_expiry on google_flows(expires);
insert into platform_migrations(version) values('002-google') on conflict do nothing;
