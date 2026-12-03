begin;
create function public.search_landmarks(query text default '')
returns table(name text, description text, point jsonb)
language sql stable set search_path = public, extensions as $$
  select distinct s.name, s.landmark_description, jsonb_build_array(st_x(s.location), st_y(s.location))
  from public.stops s
  join public.routes r on r.id=s.route_id
  where r.status='verified'
    and (strpos(lower(s.name), lower(trim(query))) > 0
      or strpos(lower(s.landmark_description), lower(trim(query))) > 0
      or strpos(lower(r.alias), lower(trim(query))) > 0)
  order by 1 limit 25;
$$;
revoke execute on function public.search_landmarks(text) from public;
grant execute on function public.search_landmarks(text) to anon, authenticated;
commit;
