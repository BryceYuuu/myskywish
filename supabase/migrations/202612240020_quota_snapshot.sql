-- Only the existing private worker may sample these two aggregates.
-- A rolling 31 days deliberately covers a full billing month.
create function public.app_quota_snapshot()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  return pg_catalog.jsonb_build_object(
    'bytes', pg_catalog.pg_database_size(pg_catalog.current_database()),
    'users', (select count(*) from auth.users
              where last_sign_in_at >= now() - interval '31 days'
                 or created_at >= now() - interval '31 days')
  );
end;
$$;
revoke all on function public.app_quota_snapshot() from public, anon, authenticated;
grant execute on function public.app_quota_snapshot() to service_role;
