-- Admin dashboard: application status, private contact details, notifications. Run after messages.sql.
alter table public.profiles add column status text not null default 'pending' check (status in ('pending', 'approved', 'declined', 'off'));
update public.profiles set status = 'approved' where approved;
alter table public.profiles add constraint approved_matches_status check (approved = (status = 'approved'));

-- details that customers never see: each developer sees their own, an admin sees all
create table public.private_details (
  id uuid primary key references public.profiles (id) on delete cascade,
  phone text not null default '' check (phone = '' or phone ~ '^[0-9+() -]{6,30}$'),
  seen_at timestamptz not null default now() -- when an admin last opened notifications
);
insert into public.private_details (id, seen_at) select id, created_at from public.profiles;
alter table public.private_details enable row level security;
revoke all on public.private_details from anon, authenticated;
grant select on public.private_details to authenticated;
grant update (phone, seen_at) on public.private_details to authenticated;
create policy "own details or an admin" on public.private_details for select to authenticated using (id = (select auth.uid()) or public.is_admin());
create policy "developers edit their own details" on public.private_details for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create or replace function public.new_developer() returns trigger language plpgsql security definer set search_path = '' as $$
declare tel text := trim(coalesce(new.raw_user_meta_data ->> 'phone', ''));
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(nullif(left(trim(new.raw_user_meta_data ->> 'name'), 80), ''), 'New developer'));
  insert into public.private_details (id, phone) values (new.id, case when tel ~ '^[0-9+() -]{6,30}$' then tel else '' end);
  return new;
end $$;

-- only an admin can approve, decline or turn off a developer
drop function public.set_approved(uuid, boolean);
create function public.set_status(developer uuid, value text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Only an admin can do this' using errcode = '42501'; end if;
  update public.profiles set status = value, approved = (value = 'approved') where id = developer;
end $$;
revoke execute on function public.set_status(uuid, text) from public, anon;
grant execute on function public.set_status(uuid, text) to authenticated;

-- sign-in email and last sign-in live in auth.users, so an admin reads them here
create function public.admin_contacts() returns table (id uuid, email text, phone text, last_sign_in_at timestamptz) language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Only an admin can do this' using errcode = '42501'; end if;
  return query select u.id, u.email::text, d.phone, u.last_sign_in_at from auth.users u join public.private_details d on d.id = u.id;
end $$;
revoke execute on function public.admin_contacts() from public, anon;
grant execute on function public.admin_contacts() to authenticated;
