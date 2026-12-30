create table if not exists users(
 id text primary key, email text unique not null, name text not null, password text not null
);
create table if not exists sessions(
 digest text primary key, uid text references users on delete cascade, expires bigint not null
);
create index if not exists session_owner on sessions(uid);
create table if not exists spaces(
 id text primary key, name text not null, memory boolean default true, ai boolean default false
);
create table if not exists members(
 wid text references spaces, uid text references users, role text not null check(role in ('owner','admin','responder','viewer')), primary key(wid,uid)
);
create index if not exists membership on members(uid,wid);
create table if not exists invites(
 digest text primary key, wid text references spaces, role text not null, expires bigint not null
);
create table if not exists records(
 wid text references spaces, kind text not null, id text not null, data jsonb not null,
 created bigint not null, primary key(wid,kind,id)
);
create index if not exists recent on records(wid,kind,created desc,id);
create index if not exists related on records(wid,kind,(data->>'incidentId'),created);
create table if not exists hooks(wid text primary key references spaces,digest text unique not null);
