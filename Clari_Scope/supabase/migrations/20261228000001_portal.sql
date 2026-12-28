create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  ref text unique not null default upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)),
  client_name text not null check (char_length(client_name) between 1 and 120),
  client_email text not null check (char_length(client_email) between 3 and 254),
  client_phone text check (char_length(client_phone) <= 40),
  request_text text not null check (char_length(request_text) between 1 and 8000),
  project_type text not null default 'Website',
  status text not null default 'new' check (status in ('new','analyzing','reviewed','closed')),
  workspace_state jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

alter table public.requests enable row level security;
alter table public.admins enable row level security;
revoke all on public.requests from anon;
revoke all on public.admins from anon;

create policy "admin reads own flag" on public.admins
  for select to authenticated using (user_id = auth.uid());

create policy "admins read requests" on public.requests
  for select to authenticated using (exists (select 1 from public.admins a where a.user_id = auth.uid()));

create policy "admins update requests" on public.requests
  for update to authenticated
  using (exists (select 1 from public.admins a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.admins a where a.user_id = auth.uid()));

create policy "admins delete requests" on public.requests
  for delete to authenticated using (exists (select 1 from public.admins a where a.user_id = auth.uid()));

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end
$$;

create trigger requests_touch before update on public.requests
  for each row execute function public.touch_updated_at();

create or replace function public.submit_request(
  p_name text,
  p_email text,
  p_phone text,
  p_text text,
  p_type text default 'Website'
) returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ref text;
begin
  if char_length(trim(coalesce(p_name,''))) = 0 or char_length(p_name) > 120 then
    raise exception 'invalid name';
  end if;
  if p_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(p_email) > 254 then
    raise exception 'invalid email';
  end if;
  if char_length(trim(coalesce(p_text,''))) = 0 or char_length(p_text) > 8000 then
    raise exception 'invalid request';
  end if;
  if p_type not in ('Website','E-commerce','Mobile App','UI/UX') then
    p_type := 'Website';
  end if;
  if (select count(*) from public.requests where client_email = trim(p_email) and created_at > now() - interval '10 minutes') >= 5 then
    raise exception 'too many requests';
  end if;
  insert into public.requests(client_name, client_email, client_phone, request_text, project_type)
  values (trim(p_name), trim(p_email), nullif(trim(coalesce(p_phone,'')),''), p_text, p_type)
  returning ref into v_ref;
  return v_ref;
end
$$;

revoke all on function public.submit_request(text,text,text,text,text) from public;
grant execute on function public.submit_request(text,text,text,text,text) to anon, authenticated;

do $$
begin
  alter publication supabase_realtime add table public.requests;
exception
  when duplicate_object then null;
end
$$;
