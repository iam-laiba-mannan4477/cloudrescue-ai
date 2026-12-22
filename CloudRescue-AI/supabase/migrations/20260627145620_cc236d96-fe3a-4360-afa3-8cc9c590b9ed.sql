
create extension if not exists pg_cron;
create extension if not exists pg_net;

create table if not exists public.app_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
grant select on public.app_settings to authenticated;
grant all on public.app_settings to service_role;
alter table public.app_settings enable row level security;
create policy "service role manages app_settings" on public.app_settings
  for all to service_role using (true) with check (true);

insert into public.app_settings (key, value) values ('app_url', 'http://localhost:3000')
on conflict (key) do nothing;

do $$ begin perform cron.unschedule('cloudrescue-aws-watcher'); exception when others then null; end $$;

select cron.schedule(
  'cloudrescue-aws-watcher',
  '*/5 * * * *',
  $cron$
  select net.http_post(
    url := (select value from public.app_settings where key = 'app_url') || '/api/public/watcher/tick',
    headers := jsonb_build_object('content-type','application/json'),
    body := jsonb_build_object('source','pg_cron')::text
  );
  $cron$
);
