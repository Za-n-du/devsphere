-- DevSphere database. Run once in Supabase: SQL Editor > New query > paste > Run.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default 'New developer' check (char_length(name) between 1 and 80),
  role text not null default '' check (char_length(role) <= 80),
  location text not null default '' check (char_length(location) <= 80),
  bio text not null default '' check (char_length(bio) <= 1200),
  skills text[] not null default '{}' check (cardinality(skills) <= 30 and char_length(array_to_string(skills, ',')) <= 900),
  kinds text[] not null default '{}' check (kinds <@ array['web', 'mobile', 'store', 'design', 'qa']),
  photo text check (photo like id::text || '/%' and photo ~ '^[A-Za-z0-9/._-]{1,120}$'),
  approved boolean not null default false,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  client text not null default '' check (char_length(client) <= 100),
  summary text not null default '' check (char_length(summary) <= 600),
  skills text[] not null default '{}' check (cardinality(skills) <= 12 and char_length(array_to_string(skills, ',')) <= 400),
  link text check (link ~* '^https?://' and char_length(link) <= 300),
  image text check (image like owner::text || '/%' and image ~ '^[A-Za-z0-9/._-]{1,120}$'),
  created_at timestamptz not null default now()
);
create index on public.projects (owner);

-- every new account gets a hidden profile
create function public.new_developer() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(nullif(left(trim(new.raw_user_meta_data ->> 'name'), 80), ''), 'New developer'));
  return new;
end $$;
create trigger new_developer after insert on auth.users for each row execute function public.new_developer();

create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and is_admin)
$$;

-- only an admin can show or hide a developer
create function public.set_approved(developer uuid, value boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Only an admin can do this' using errcode = '42501'; end if;
  update public.profiles set approved = value where id = developer;
end $$;
revoke execute on function public.new_developer() from public, anon, authenticated;
revoke execute on function public.set_approved(uuid, boolean) from public, anon;
grant execute on function public.set_approved(uuid, boolean) to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- who can touch what
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
revoke all on public.profiles, public.projects from anon, authenticated;
grant select on public.profiles, public.projects to anon, authenticated;
grant update (name, role, location, bio, skills, kinds, photo) on public.profiles to authenticated;
grant insert (title, client, summary, skills, link, image) on public.projects to authenticated;
grant update (title, client, summary, skills, link, image) on public.projects to authenticated;
grant delete on public.projects to authenticated;

create policy "approved profiles are public" on public.profiles for select using (approved or id = auth.uid() or public.is_admin());
create policy "developers edit their own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "work of approved developers is public" on public.projects for select
  using (owner = auth.uid() or public.is_admin() or exists (select 1 from public.profiles p where p.id = owner and p.approved));
create policy "developers add their own work" on public.projects for insert to authenticated with check (owner = auth.uid());
create policy "developers edit their own work" on public.projects for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
create policy "developers or an admin remove work" on public.projects for delete to authenticated using (owner = auth.uid() or public.is_admin());

-- photos and project pictures: anyone can see them, each developer writes only in their own folder
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 3145728, array['image/jpeg', 'image/png', 'image/webp']);
create policy "developers see their own files" on storage.objects for select to authenticated using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "developers add their own files" on storage.objects for insert to authenticated with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "developers remove their own files" on storage.objects for delete to authenticated using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
