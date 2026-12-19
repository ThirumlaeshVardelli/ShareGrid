create table accounts (
 id uuid primary key,
 email varchar(254) unique not null check(email=lower(email)),
 display_name varchar(80) not null,
 role text not null check(role in ('INDIVIDUAL_DONOR','RECIPIENT','BUSINESS_DONOR','INSTITUTION_MANAGER','VOLUNTEER','ADMIN')),
 password_hash text not null,
 verified boolean not null default false,
 created_at timestamptz not null default now()
);
create table sessions (
 id uuid primary key,
 owner_id uuid not null references accounts on delete cascade,
 refresh_id uuid not null unique,
 expires_at timestamptz not null
);
create index sessions_owner on sessions(owner_id);
create table email_actions (
 digest text primary key,
 owner_id uuid not null references accounts on delete cascade,
 purpose text not null check(purpose in ('verify','reset')),
 expires_at timestamptz not null,
 unique(owner_id,purpose)
);
create table bookmarks (
 owner_id uuid not null references accounts on delete cascade,
 resource varchar(100) not null,
 primary key(owner_id,resource)
);
create table institutions (
 id uuid primary key,
 manager uuid unique not null references accounts,
 name varchar(120) not null,
 evidence varchar(500) not null,
 status text not null default 'PENDING' check(status in ('PENDING','APPROVED','REJECTED')),
 reviewer uuid references accounts,
 reviewed_at timestamptz,
 check(manager<>reviewer),
 check((status='PENDING')=(reviewer is null))
);
create index institution_status on institutions(status);
create table institution_reviews (
 id bigint generated always as identity primary key,
 institution_id uuid not null references institutions,
 reviewer uuid not null references accounts,
 decision text not null check(decision in ('APPROVED','REJECTED')),
 evidence text not null,
 reviewed_at timestamptz not null default now()
);