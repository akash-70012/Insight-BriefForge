insert into public.admins (user_id)
select id from auth.users where email = 'admin@insight.demo'
on conflict do nothing;
