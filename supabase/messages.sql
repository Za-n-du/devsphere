-- Customer messages. Run after schema.sql.
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (email ~ '^[^@\s]+@[^@\s]+$' and char_length(email) <= 200),
  subject text not null default '' check (char_length(subject) <= 200),
  body text not null check (char_length(body) between 1 and 6000),
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.messages (created_at);

-- a simple brake on spam: 60 messages an hour for the whole site
create function public.limit_messages() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.messages where created_at > now() - interval '1 hour') >= 60 then
    raise exception 'Too many messages. Try again later.' using errcode = '54000';
  end if;
  return new;
end $$;
revoke execute on function public.limit_messages() from public, anon, authenticated;
create trigger limit_messages before insert on public.messages for each row execute function public.limit_messages();

alter table public.messages enable row level security;
revoke all on public.messages from anon, authenticated;
grant insert (name, email, subject, body) on public.messages to anon, authenticated;
grant select, delete on public.messages to authenticated;
grant update (done) on public.messages to authenticated;
create policy "anyone can send a message" on public.messages for insert with check (not done);
create policy "admin reads messages" on public.messages for select to authenticated using (public.is_admin());
create policy "admin updates messages" on public.messages for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin deletes messages" on public.messages for delete to authenticated using (public.is_admin());
