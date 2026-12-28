-- Up Migration
create table owner (
  id bigint generated always as identity primary key,
  email text not null unique check (email = lower(email)),
  password_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- single owner account: every row has the same index value, so a second row fails
create unique index owner_single_row on owner ((true));

-- trigger
create trigger owner_set_updated_at
before update on owner
for each row execute function set_updated_at();

create table sessions (
  id bigint generated always as identity primary key,
  owner_id bigint not null references owner (id) on delete cascade,
  -- SHA-256 of the cookie token, in hex; the token itself is never stored
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),

  check (expires_at > created_at)
);

-- Down Migration
drop table sessions;
drop table owner;
