-- Optional review leads. No live routes are published by this seed.
insert into public.route_suggestions (id,submitted_by,mode,route_name,alias,path_description,landmarks,source_url) values
('abb14030-0890-4114-8801-099b5bd095a1',null,'jeep','SM City Taytay → Cubao','Cubao','Reddit lead for a possible direct jeep. Confirm where and when it loads, the path, stop locations, and the fare.',['SM City Taytay','Cubao'],'https://www.reddit.com/r/HowToGetTherePH/comments/1oko5sk/'),
('abb14030-0890-4114-8801-099b5bd095a2',null,'jeep','Cubao → Tikling → SM City Taytay','Taytay','Reddit leads mention P. Tuazon near SM Cubao or the Araneta jeep terminal. Confirm the terminal, Tikling stop, Taytay drop-off and fare.',['SM City Cubao','Tikling','SM City Taytay'],'https://www.reddit.com/r/HowToGetTherePH/comments/1sgtjap/'),
('abb14030-0890-4114-8801-099b5bd095a3',null,'jeep','SM City Taytay → Taytay Tiangge','Taytay Tiangge','Reddit lead mentions Angono or Binangonan jeeps passing the mall before Tiangge. Confirm local boarding, drop-off and fare.',['SM City Taytay','Taytay Tiangge'],'https://www.reddit.com/r/HowToGetTherePH/comments/1hxwv6w/')
on conflict (id) do nothing;
