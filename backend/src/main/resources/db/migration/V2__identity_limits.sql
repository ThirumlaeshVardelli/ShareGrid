create table identity_limits (
    bucket text primary key,
    attempts integer not null,
    expires_at timestamptz not null
);
create index identity_limit_expiry on identity_limits(expires_at);