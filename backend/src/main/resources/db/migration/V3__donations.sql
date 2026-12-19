create table donations (
    id uuid primary key,
    owner_id uuid not null references accounts,
    title varchar(90) not null,
    category text not null check(category in ('Food','Groceries','Clothes','Books','Furniture','Essentials')),
    description varchar(800) not null,
    detail varchar(200) not null,
    area varchar(80) not null,
    quantity integer not null check(quantity between 1 and 1000000),
    unit varchar(24) not null,
    distributed integer not null default 0 check(distributed between 0 and quantity),
    partial boolean not null,
    available timestamptz not null,
    pickup_end timestamptz not null,
    expiry timestamptz not null,
    prepared timestamptz,
    status text not null default 'ACTIVE' check(status in ('ACTIVE','COMPLETED','CANCELLED','EXPIRED')),
    version bigint not null default 1,
    created timestamptz not null default now(),
    check(available < pickup_end and pickup_end <= expiry),
    check((category='Food')=(prepared is not null)),
    check(prepared is null or prepared<=available),
    check((status='COMPLETED')=(distributed=quantity)),
    check(partial or distributed=0 or distributed=quantity)
);
create index donations_expiring on donations(pickup_end) where status='ACTIVE';
create index donations_category on donations(category,created desc) where status='ACTIVE';
create index donations_owner on donations(owner_id,created desc);
create table pickup_details (
    donation uuid primary key references donations,
    address varchar(300) not null,
    contact varchar(120) not null
);
create table donation_images (
    id uuid primary key,
    donation uuid not null references donations,
    content bytea not null,
    position int not null check(position between 0 and 4),
    unique(donation,position) deferrable initially deferred
);
create table donation_commands (
    actor uuid not null references accounts,
    request_id uuid not null,
    fingerprint bytea not null,
    donation uuid not null,
    primary key(actor,request_id)
);
create table donation_events (
    id bigint generated always as identity primary key,
    donation uuid not null references donations,
    actor uuid references accounts,
    action text not null,
    quantity integer not null,
    distributed integer not null,
    version bigint not null,
    occurred timestamptz not null default clock_timestamp(),
    unique(donation,version)
);
create table donation_outbox (
    event_id bigint primary key references donation_events,
    published_at timestamptz
);
create function enqueue_donation_event() returns trigger language plpgsql as $$
begin
    insert into donation_outbox(event_id) values(new.id);
    return new;
end $$;
create trigger donation_outbox_insert after insert on donation_events
    for each row execute function enqueue_donation_event();
