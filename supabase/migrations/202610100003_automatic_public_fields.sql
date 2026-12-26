-- The application assigns location on first publication from a trusted IP-geography provider.
-- Client-provided legacy title/nickname/location fields cannot alter these public facts.
create or replace function private.normalize_idea_fields() returns trigger
language plpgsql set search_path='' as $$
begin
  new.title := left(new.body, 28);
  if tg_op = 'INSERT' then
    new.nickname := '一位点灯的人';
  else
    -- Moving networks while editing must not silently relocate an existing lamp.
    new.location_id := old.location_id;
    new.nickname := old.nickname;
  end if;
  return new;
end $$;
revoke all on function private.normalize_idea_fields() from public,anon,authenticated;
grant execute on function private.normalize_idea_fields() to service_role;
create trigger normalize_idea_fields before insert or update on private.ideas
for each row execute function private.normalize_idea_fields();
