begin;
create schema if not exists extensions;
create extension if not exists postgis with schema extensions;
set local search_path = public, extensions;

create type public.transit_mode as enum ('jeep','tricycle','bus');
create type public.route_status as enum ('verified','pending');
create type public.suggestion_status as enum ('pending','approved','rejected');

create table public.users (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80)
);
create table public.reviewers (id uuid primary key references auth.users on delete cascade);
create table public.route_suggestions (
  id uuid primary key default gen_random_uuid(),
  submitted_by uuid default auth.uid() references auth.users on delete set null,
  mode public.transit_mode not null,
  route_name text not null check (char_length(trim(route_name)) between 1 and 120),
  alias text not null default '' check (char_length(alias) <= 80),
  category text not null default 'missing_route' check (category in ('missing_route','landmark','fare','rail_connection')),
  path_description text not null check (char_length(trim(path_description)) between 1 and 2000),
  landmarks text[] not null check (cardinality(landmarks) between 2 and 20 and char_length(array_to_string(landmarks, ',')) <= 2000),
  fare_estimate numeric(8,2) check (fare_estimate >= 0),
  status public.suggestion_status not null default 'pending',
  votes_up integer not null default 0,
  votes_down integer not null default 0,
  source_url text,
  created_at timestamptz not null default now(),
  reviewed_by uuid references auth.users on delete set null,
  reviewed_at timestamptz
);
create table public.routes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  alias text not null default '',
  mode public.transit_mode not null,
  path geometry(LineString,4326) not null,
  fare_estimate numeric(8,2) check (fare_estimate >= 0),
  status public.route_status not null default 'pending',
  suggestion_id uuid unique references public.route_suggestions
);
create table public.stops (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.routes on delete cascade,
  name text not null,
  landmark_description text not null,
  location geometry(Point,4326) not null,
  order_index integer not null check (order_index >= 0),
  unique(route_id, order_index)
);
create index routes_path_geography on public.routes using gist ((path::geography));

alter table public.users enable row level security;
alter table public.reviewers enable row level security;
alter table public.route_suggestions enable row level security;
alter table public.routes enable row level security;
alter table public.stops enable row level security;

create function public.is_reviewer() returns boolean language sql stable security definer
set search_path = '' as $$
  select exists (select from public.reviewers where id = auth.uid());
$$;
create function public.create_profile() returns trigger language plpgsql security definer
set search_path = '' as $$
begin
  insert into public.users (id, display_name) values
  (new.id, coalesce(nullif(left(trim(new.raw_user_meta_data->>'display_name'),80),''),'Commuter'));
  return new;
end;
$$;
create trigger commute_profile_after_signup after insert on auth.users
for each row execute function public.create_profile();
insert into public.users (id,display_name)
select id, coalesce(nullif(left(trim(raw_user_meta_data->>'display_name'),80),''),'Commuter')
from auth.users on conflict (id) do nothing;

create policy profile_self on public.users for select to authenticated using (id = auth.uid());
create policy suggestion_owned_or_reviewable on public.route_suggestions for select to authenticated
using (submitted_by = auth.uid() or (select public.is_reviewer()));
create policy submit_pending on public.route_suggestions for insert to authenticated
with check (submitted_by = auth.uid() and status = 'pending' and votes_up = 0 and votes_down = 0);
create policy verified_routes on public.routes for select to anon, authenticated using (status = 'verified');
create policy verified_stops on public.stops for select to anon, authenticated
using (exists (select from public.routes r where r.id = route_id and r.status = 'verified'));

revoke all on public.users, public.reviewers, public.routes, public.stops, public.route_suggestions from public, anon, authenticated;
grant select on public.routes, public.stops to anon, authenticated;
grant select on public.users, public.route_suggestions to authenticated;
grant insert (mode,route_name,alias,category,path_description,landmarks,fare_estimate) on public.route_suggestions to authenticated;

create function public.nearby_routes(origin_lng double precision, origin_lat double precision)
returns table(id uuid, name text, alias text, mode public.transit_mode, fare_estimate numeric, points jsonb, stops jsonb)
language sql stable set search_path = public, extensions as $$
  select r.id,r.name,r.alias,r.mode,r.fare_estimate,
    st_asgeojson(r.path)::jsonb->'coordinates',
    coalesce((select jsonb_agg(jsonb_build_array(s.name,s.landmark_description,
       jsonb_build_array(st_x(s.location),st_y(s.location))) order by s.order_index)
       from public.stops s where s.route_id=r.id),'[]'::jsonb)
  from public.routes r
  where r.status = 'verified'
    and st_dwithin(r.path::geography, st_setsrid(st_makepoint(origin_lng,origin_lat),4326)::geography, 1200)
  order by st_distance(r.path::geography,st_setsrid(st_makepoint(origin_lng,origin_lat),4326)::geography)
  limit 100;
$$;

create function public.review_suggestion(suggestion_key uuid, approve boolean, path_points jsonb default null, ordered_stops jsonb default null)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare
  suggestion public.route_suggestions%rowtype;
  new_route uuid;
  route_path geometry;
  stop_entry jsonb;
  stop_point geometry;
  index_number integer := 0;
  previous_position double precision := -1;
  stop_position double precision;
begin
  if not public.is_reviewer() then raise exception 'Reviewer access required'; end if;
  if approve is null then raise exception 'A review decision is required'; end if;
  select * into suggestion from public.route_suggestions where id=suggestion_key for update;
  if not found or suggestion.status <> 'pending' then raise exception 'Suggestion is no longer pending'; end if;

  if approve and suggestion.category in ('missing_route','rail_connection') then
    if path_points is null or ordered_stops is null then raise exception 'Add a path and at least two stops'; end if;
    if jsonb_typeof(path_points) <> 'array' or jsonb_typeof(ordered_stops) <> 'array' then raise exception 'Expected arrays for path and stops'; end if;
    if jsonb_array_length(path_points) not between 2 and 500 or jsonb_array_length(ordered_stops) not between 2 and 50 then
      raise exception 'Use 2–500 path points and 2–50 stops';
    end if;
    route_path := st_setsrid(st_geomfromgeojson(jsonb_build_object('type','LineString','coordinates',path_points)),4326);
    if st_ndims(route_path) <> 2 or not st_isvalid(route_path) or not st_coveredby(route_path,st_makeenvelope(116,4,127,22,4326)) then
      raise exception 'Enter a valid Philippines path as [longitude, latitude]';
    end if;
    insert into public.routes(name,alias,mode,path,fare_estimate,status,suggestion_id)
    values (suggestion.route_name,suggestion.alias,suggestion.mode,route_path,suggestion.fare_estimate,'verified',suggestion.id)
    returning id into new_route;

    for stop_entry in select value from jsonb_array_elements(ordered_stops) loop
      if coalesce(length(trim(stop_entry->>'name')),0) not between 1 and 120 or
         coalesce(length(trim(stop_entry->>'landmark')),0) not between 1 and 300 or
         coalesce(jsonb_typeof(stop_entry->'lng'),'') <> 'number' or
         coalesce(jsonb_typeof(stop_entry->'lat'),'') <> 'number' then raise exception 'Each stop needs a name, landmark, lng and lat'; end if;
      stop_point := st_setsrid(st_makepoint((stop_entry->>'lng')::double precision,(stop_entry->>'lat')::double precision),4326);
      if not st_coveredby(stop_point,st_makeenvelope(116,4,127,22,4326)) or
         not st_dwithin(stop_point::geography,route_path::geography,200) then raise exception 'Each stop must be within 200 meters of the path'; end if;
      stop_position := st_linelocatepoint(route_path,stop_point);
      if stop_position <= previous_position then raise exception 'Stops must follow the direction of the path'; end if;
      insert into public.stops(route_id,name,landmark_description,location,order_index)
      values(new_route,trim(stop_entry->>'name'),trim(stop_entry->>'landmark'),stop_point,index_number);
      index_number := index_number + 1;
      previous_position := stop_position;
    end loop;
  end if;

  update public.route_suggestions set status = case when approve then 'approved'::public.suggestion_status else 'rejected'::public.suggestion_status end,
    reviewed_by = auth.uid(), reviewed_at = now() where id = suggestion_key;
end;
$$;
revoke execute on function public.create_profile(), public.is_reviewer(), public.review_suggestion(uuid,boolean,jsonb,jsonb), public.nearby_routes(double precision,double precision) from public, anon, authenticated;
grant execute on function public.is_reviewer(), public.review_suggestion(uuid,boolean,jsonb,jsonb) to authenticated;
grant execute on function public.nearby_routes(double precision,double precision) to anon, authenticated;

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('route-evidence','route-evidence',false,5000000,array['image/png','image/jpeg','application/pdf'])
on conflict (id) do nothing;
create policy reviewer_evidence on storage.objects for all to authenticated
using (bucket_id = 'route-evidence' and (select public.is_reviewer()))
with check (bucket_id = 'route-evidence' and (select public.is_reviewer()));
commit;
