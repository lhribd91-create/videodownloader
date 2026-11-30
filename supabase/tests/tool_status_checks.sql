-- Tool on/off checks. Run in the Supabase SQL editor on a TEST project after migrations 0001-0007.
-- One transaction, rolled back at the end. Failures raise "FAIL: ...". NOT YET RUN by the author.
begin;
insert into auth.users(id, email) values
 ('00000000-0000-0000-0000-0000000000b2','tool-admin@test.local'),('00000000-0000-0000-0000-0000000000b3','tool-editor@test.local');
update public.profiles set role='admin' where id='00000000-0000-0000-0000-0000000000b2';
update public.profiles set role='editor' where id='00000000-0000-0000-0000-0000000000b3';

-- admin disables ONE tool with a message
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}',true);
set local role authenticated;
do $$ declare n int; begin
  update public.tools set is_enabled=false, maintenance_message='Back at 6 pm' where slug='youtube-downloader'; get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL: admin could not disable a tool'; end if;
  select count(*) into n from public.tools where slug <> 'youtube-downloader' and not is_enabled;
  if n <> 0 then raise exception 'FAIL: another tool was disabled too'; end if;
  select count(*) into n from public.activity_logs where action='tool_disabled' and actor_id='00000000-0000-0000-0000-0000000000b2' and details->>'slug'='youtube-downloader';
  if n <> 1 then raise exception 'FAIL: disable was not logged with the admin id'; end if;
  begin update public.tools set maintenance_message=repeat('x',201) where slug='youtube-downloader'; raise exception 'FAIL: 201-character message accepted';
  exception when check_violation then null; end;
  raise notice 'PASS admin disable + log + other tools untouched';
end $$;
reset role;

-- visitors still see the disabled tool row (so its page stays up) but cannot change it
set local role anon;
do $$ declare n int; begin
  select count(*) into n from public.tools where slug='youtube-downloader' and not is_enabled and maintenance_message='Back at 6 pm';
  if n <> 1 then raise exception 'FAIL: anon cannot read the disabled tool row'; end if;
  begin update public.tools set is_enabled=true where slug='youtube-downloader'; get diagnostics n = row_count;
    if n <> 0 then raise exception 'FAIL: anon changed a tool'; end if;
  exception when insufficient_privilege then null; end;
  select count(*) into n from public.activity_logs; if n <> 0 then raise exception 'FAIL: anon can read activity_logs'; end if;
  raise notice 'PASS anon read-only';
end $$;
reset role;

-- editor cannot change tools
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000b3","role":"authenticated"}',true);
set local role authenticated;
do $$ declare n int; begin
  begin update public.tools set is_enabled=true where slug='youtube-downloader'; get diagnostics n = row_count;
    if n <> 0 then raise exception 'FAIL: editor changed a tool'; end if;
  exception when insufficient_privilege then null; end;
  raise notice 'PASS editor cannot change tools';
end $$;
reset role;

-- admin re-enables it
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}',true);
set local role authenticated;
do $$ declare n int; begin
  update public.tools set is_enabled=true where slug='youtube-downloader'; get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL: admin could not re-enable'; end if;
  select count(*) into n from public.activity_logs where action='tool_enabled' and actor_id='00000000-0000-0000-0000-0000000000b2' and details->>'slug'='youtube-downloader';
  if n <> 1 then raise exception 'FAIL: re-enable was not logged'; end if;
  select count(*) into n from public.tools where not is_enabled; if n <> 0 then raise exception 'FAIL: a tool is still disabled'; end if;
  raise notice 'PASS re-enable + log';
end $$;
reset role;
do $$ begin raise notice 'ALL TOOL STATUS CHECKS PASSED'; end $$;
rollback;
