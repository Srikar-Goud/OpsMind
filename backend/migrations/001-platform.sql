create table if not exists platform_migrations(version text primary key,applied_at timestamptz not null default now());
create table if not exists budgets(bucket text primary key,used integer not null,expires bigint not null);
create index if not exists budgets_expiry on budgets(expires);
create table if not exists simulations(digest text primary key,expires bigint not null,payload jsonb not null);
create index if not exists simulations_expiry on simulations(expires);
create table if not exists notification_reads(wid text not null,uid text not null,event text not null,
 primary key(wid,uid,event),foreign key(wid,uid) references members(wid,uid) on delete cascade);
create index if not exists records_service on records(wid,kind,(data->>'serviceId'));
create index if not exists records_status on records(wid,kind,(data->>'status'),created desc,id);
-- Link only exact, unambiguous matches. Retain original service names for legacy clients.
with known as (select wid,data->>'name' as label,min(id) as sid from records where kind='service' group by wid,data->>'name' having count(*)=1)
update records r set data=jsonb_set(r.data,'{serviceId}',to_jsonb(k.sid))
from known k where r.wid=k.wid and r.kind in ('incident','runbook') and r.data->>'service'=k.label and r.data->>'serviceId' is null;
insert into platform_migrations(version) values('001-platform') on conflict do nothing;
