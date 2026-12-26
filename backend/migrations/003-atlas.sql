create table if not exists learning (
 uid text references users on delete cascade,
 lesson text not null,
 saved boolean not null default false,
 completed boolean not null default false,
 note text not null default '',
 viewed bigint not null default 0,
 primary key(uid,lesson)
);
create index if not exists incident_search on records using gin(to_tsvector('simple',data))
where kind='incident';
insert into platform_migrations(version) values('003-atlas') on conflict do nothing;
create table if not exists password_resets (
 uid text primary key references users on delete cascade,
 digest text unique not null,
 expires bigint not null
);
