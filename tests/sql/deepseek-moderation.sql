-- Isolated fixture database only. The runner starts a transaction and rolls it back.
-- Exercise the public service-role entrypoint, including all later wrappers.
do $test$
declare
  author_id uuid := gen_random_uuid();
  reader_id uuid := gen_random_uuid();
  admin_id uuid := gen_random_uuid();
  wish jsonb := '{"type":"dream","body":"希望和朋友一起去看海。","intent":"只是分享","consent":true,"lanternColor":"sage"}';
  clean jsonb := '{"engine":"deepseek","mode":"enforce","decision":"approve","categories":[]}';
  review jsonb;
  idea jsonb;
  reply jsonb;
  payload jsonb;
  approved_id uuid;
begin
  insert into auth.users(id) values (author_id),(reader_id);
  insert into auth.users(id,email,email_confirmed_at) values (admin_id,'admin@example.invalid',now());
  insert into private.admins(user_id) values (admin_id);
  idea := public.app_mutate(author_id, 'publish', jsonb_build_object(
    'input',wish,'machineReview',clean,'idempotencyKey','deepseek_publish'));
  approved_id := (idea->>'id')::uuid;
  if idea->>'status' is distinct from 'approved' or idea->>'publishedAt' is null
    or not exists(select from private.ideas where id=approved_id and machine_review=clean and lantern_color='sage')
    or not exists(select from public.public_ideas where id=approved_id and not (data ? 'machineReview')) then
    raise exception 'Clean wish was not published correctly';
  end if;

  for review in select value from jsonb_array_elements('[
    null, {}, {"mode":"enforce","decision":"approve","categories":[]},
    {"engine":"deepseek","decision":"approve","categories":[]},
    {"engine":"deepseek","mode":"enforce","categories":[]},
    {"engine":"deepseek","mode":"shadow","decision":"approve","categories":[]},
    {"engine":"deepseek","mode":"enforce","decision":"review","categories":[]},
    {"engine":"deepseek","mode":"enforce","decision":"approve"},
    {"engine":"deepseek","mode":"enforce","decision":"approve","categories":"[]"},
    {"engine":"deepseek","mode":"enforce","decision":"approve","categories":["hate"]},
    {"engine":"rules","mode":"enforce","decision":"approve","categories":[]},
    {"engine":"unavailable","mode":"enforce","decision":"approve","categories":[]},
    {"engine":"unknown","mode":"enforce","decision":"approve","categories":[]}
  ]'::jsonb)
  loop
    payload := jsonb_build_object('input',wish,'machineReview',review,'idempotencyKey',gen_random_uuid());
    idea := public.app_mutate(author_id, 'publish', payload);
    if idea->>'status' is distinct from 'pending' or idea->>'publishedAt' is not null
      or exists(select from public.public_ideas where id=(idea->>'id')::uuid) then
      raise exception 'Untrusted wish was made public';
    end if;
    idea := public.app_mutate(author_id,'publish',payload || jsonb_build_object('machineReview', clean));
    if idea->>'status' is distinct from 'pending' then raise exception 'Replay changed decision'; end if;
    reply := public.app_mutate(reader_id, 'reply', jsonb_build_object(
      'ideaId',approved_id,'body','我也想试试。','machineReview',review,'idempotencyKey',gen_random_uuid()));
    if reply->>'status' is distinct from 'pending' then raise exception 'Untrusted reply was made public'; end if;
  end loop;
  if exists(select from private.notifications where user_id=author_id) then
    raise exception 'Pending replies produced a notification';
  end if;

  payload := jsonb_build_object('ideaId',approved_id,'body','可以从海边小镇开始。','nickname','小舟',
    'machineReview',clean,'idempotencyKey','deepseek_reply');
  reply := public.app_mutate(reader_id,'reply',payload);
  perform public.app_mutate(reader_id,'reply',payload);
  if reply->>'status' is distinct from 'approved' or reply->>'nickname' is distinct from '小舟'
    or not exists(select from private.replies where id=(reply->>'id')::uuid and machine_review=clean)
    or (select count(*) from private.notifications where user_id=author_id) <> 1 then
    raise exception 'Clean reply or notification failed';
  end if;

  payload := jsonb_build_object('id',approved_id,'input',wish || '{"body":"想和朋友一起骑车去海边。"}'::jsonb);
  idea := public.app_mutate(author_id,'edit', payload);
  if idea->>'status' is distinct from 'pending' or exists(select from public.public_ideas where id=approved_id) then
    raise exception 'Edit reused a previous decision';
  end if;
  perform public.app_mutate(admin_id, 'review', jsonb_build_object('target','idea','decision','reject',
    'id',approved_id,'expectedRevision',idea->'revision'));
  idea := public.app_mutate(author_id,'edit',payload || jsonb_build_object('machineReview',clean));
  if idea->>'status' is distinct from 'approved'
    or not exists(select from private.moderation_actions where target_id=approved_id and decision='reject') then
    raise exception 'New review or historical manual audit lost on edit';
  end if;

  idea := public.app_mutate(author_id, 'publish', jsonb_build_object('input',wish,
    'machineReview',clean || '{"engine":"openai"}'::jsonb,'idempotencyKey','openai_publish'));
  if idea->>'status' is distinct from 'approved' then raise exception 'OpenAI regression'; end if;
end;
$test$;
