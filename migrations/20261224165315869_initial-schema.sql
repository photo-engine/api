-- Up Migration
-- trigger function: keeps updated_at current
create function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table session_types (
  id bigint generated always as identity primary key,
  title jsonb not null check (
    title ? 'en'
    and jsonb_typeof(title->'en') = 'string'
    and title->>'en' <> ''
  ),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  position integer not null unique deferrable initially deferred,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- trigger
create trigger session_types_set_updated_at
before update on session_types
for each row execute function set_updated_at();

create table photos (
  id bigint generated always as identity primary key,
  file_key text not null unique,
  width integer not null check (width > 0),
  height integer not null check (height > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- trigger
create trigger photos_set_updated_at
before update on photos
for each row execute function set_updated_at();

create table series (
  id bigint generated always as identity primary key,
  title jsonb not null check (
    title ? 'en'
    and jsonb_typeof(title->'en') = 'string'
    and title->>'en' <> ''
  ),
  description jsonb check (
    description is null
    or (
      description ? 'en'
      and jsonb_typeof(description->'en') = 'string'
      and description->>'en' <> ''
    )
  ),
  shot_on date not null,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  main_photo_id bigint references photos (id) on delete set null,
  session_type_id bigint not null references session_types (id) on delete restrict,
  position integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,

  unique (session_type_id, slug),
  unique (session_type_id, position) deferrable initially deferred
);

create index on series (main_photo_id);

-- trigger
create trigger series_set_updated_at
before update on series
for each row execute function set_updated_at();

create table series_photos (
  series_id bigint references series (id) on delete cascade,
  photo_id bigint references photos (id) on delete cascade,
  position integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  primary key (series_id, photo_id),
  unique (series_id, position) deferrable initially deferred
);

create index on series_photos (photo_id);

-- cover photo must be one of the series' own photos
alter table series add constraint series_main_photo_in_series
  foreign key (id, main_photo_id) references series_photos (series_id, photo_id)
  on delete set null (main_photo_id);

-- trigger
create trigger series_photos_set_updated_at
before update on series_photos
for each row execute function set_updated_at();

-- Down Migration
alter table series drop constraint series_main_photo_in_series;
drop table series_photos;
drop table series;
drop table photos;
drop table session_types;
drop function set_updated_at();

