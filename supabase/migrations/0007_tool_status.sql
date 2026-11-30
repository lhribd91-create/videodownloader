-- Phase 4: per-tool on/off switch with an optional maintenance message.
-- Run after 0001-0006. Does not change or remove anything from earlier migrations.

alter table public.tools
  add column if not exists maintenance_message text,
  add column if not exists status_changed_at timestamptz;
alter table public.tools
  add constraint tools_maintenance_message_len check (maintenance_message is null or char_length(maintenance_message) <= 200);

-- A disabled tool's page must stay reachable (it shows the "temporarily unavailable" notice), so the public
-- may now read every tool row, enabled or not. Writes stay admin-only (policy tools_admin_write from 0002).
-- Nothing sensitive lives on this table; who changed a tool is kept in activity_logs, which only admins can read.
drop policy if exists tools_public on public.tools;
create policy tools_public on public.tools for select to anon, authenticated using (true);

-- Every status change is logged by the database itself, so no code path (admin form, SQL editor, future API)
-- can change a tool without leaving a record. actor_id is the signed-in admin (auth.uid()); it is NULL only for
-- service-role or SQL-editor changes. The timestamp is activity_logs.created_at (also copied to status_changed_at).
create or replace function public.log_tool_status() returns trigger language plpgsql security definer set search_path = public as $$
declare act text;
begin
  if new.is_enabled is distinct from old.is_enabled then
    act := case when new.is_enabled then 'tool_enabled' else 'tool_disabled' end;
  elsif new.maintenance_message is distinct from old.maintenance_message then
    act := 'tool_message_updated';
  else
    return new;
  end if;
  new.status_changed_at := now();
  insert into public.activity_logs(actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), act, 'tool', new.id::text,
          jsonb_build_object('slug', new.slug, 'enabled', new.is_enabled, 'message', new.maintenance_message));
  return new;
end $$;
drop trigger if exists tools_status_log on public.tools;
create trigger tools_status_log before update on public.tools for each row execute function public.log_tool_status();
