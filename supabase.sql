create table profiles(id uuid primary key references auth.users on delete cascade, pseudo text not null, service text not null, role text not null default 'attente' check(role in('attente','membre','admin')), created_at timestamptz default now());
create table events(id uuid primary key default gen_random_uuid(), name text not null, status text not null default 'En cours' check(status in('En cours','Maîtrisé','Clos')), created_at timestamptz default now());
create table messages(id uuid primary key default gen_random_uuid(), event_id uuid not null references events, author text not null default '', priority text not null, category text not null, body text not null check(length(body)<=2000), created_at timestamptz default now());
create table moyens(id uuid primary key default gen_random_uuid(), event_id uuid not null references events, name text not null, engaged boolean not null default false, created_at timestamptz default now());

create function my_role() returns text language sql stable security definer set search_path=public as $$ select role from profiles where id=auth.uid() $$;
create function new_profile() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into profiles(id,pseudo,service) values(new.id,coalesce(new.raw_user_meta_data->>'pseudo','Joueur'),coalesce(new.raw_user_meta_data->>'service','Mairie')); return new; end $$;
create trigger on_signup after insert on auth.users for each row execute function new_profile();
-- signature et heure imposées par le serveur
create function sign_message() returns trigger language plpgsql security definer set search_path=public as $$
begin select pseudo||' ('||service||')' into new.author from profiles where id=auth.uid(); new.created_at=now(); return new; end $$;
create trigger sign before insert on messages for each row execute function sign_message();

alter table profiles enable row level security; alter table events enable row level security;
alter table messages enable row level security; alter table moyens enable row level security;
grant select,insert,update on profiles,events,messages,moyens to authenticated;

create policy p_read on profiles for select using(id=auth.uid() or my_role() in('membre','admin'));
create policy p_admin on profiles for update using(my_role()='admin');
create policy e_read on events for select using(my_role() in('membre','admin'));
create policy e_add on events for insert with check(my_role()='admin');
create policy e_upd on events for update using(my_role()='admin');
create policy m_read on messages for select using(my_role() in('membre','admin'));
create policy m_add on messages for insert with check(my_role() in('membre','admin') and exists(select 1 from events e where e.id=event_id and e.status<>'Clos'));
create policy y_read on moyens for select using(my_role() in('membre','admin'));
create policy y_add on moyens for insert with check(my_role() in('membre','admin'));
create policy y_upd on moyens for update using(my_role() in('membre','admin'));

alter publication supabase_realtime add table profiles,events,messages,moyens;
