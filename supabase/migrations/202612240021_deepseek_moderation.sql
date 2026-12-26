-- 006 implemented the three machine-review decisions. 007 moved that function
-- into private, then later releases wrapped it with account and profile rules.
-- Change only the engine allowlist in that function. Keep its OID, grants,
-- review payloads, submission replay checks, notifications and all existing rows.
do $migration$
declare
  target constant regprocedure := 'private.mutate_before_optional_reason(uuid,text,jsonb)'::regprocedure;
  rpc constant regprocedure := 'public.app_mutate(uuid,text,jsonb)'::regprocedure;
  old_gate constant text := $gate$p_data->'machineReview'->>'mode'='enforce' and p_data->'machineReview'->>'engine'='openai' and p_data->'machineReview'->>'decision'='approve'$gate$;
  -- Older OpenAI payloads retain their original contract. A DeepSeek approval
  -- must also explicitly carry an empty array of risk signals.
  new_gate constant text := replace(old_gate,
    $v$p_data->'machineReview'->>'engine'='openai'$v$,
    $v$(p_data->'machineReview'->>'engine'='openai' or (p_data->'machineReview'->>'engine'='deepseek' and p_data->'machineReview'->'categories'='[]'::jsonb))$v$);
  body text;
  original text;
  updated text;
begin
  if has_function_privilege('anon', rpc, 'execute')
     or has_function_privilege('authenticated', rpc, 'execute')
     or not has_function_privilege('service_role', rpc, 'execute')
     or has_function_privilege('anon', target, 'execute')
     or has_function_privilege('authenticated', target, 'execute')
     or has_function_privilege('service_role', target, 'execute') then
    raise exception 'Unexpected moderation function grants. No changes applied.';
  end if;

  select prosrc into strict body from pg_catalog.pg_proc
    where oid = target and prosecdef and proconfig @> array['search_path=""'];
  -- Verify the known 006 body, ignoring CRLF and surrounding whitespace.
  -- Normalize our own change first for safe replay. Reject partial upgrades.
  original := replace(body, new_gate, old_gate);
  if encode(sha256(convert_to(btrim(replace(original,chr(13),''),E' \n\t'),'UTF8')),'hex')
       <> '8239bd0f598c82c5f83a64b9c7bc4b00099a4cb7459a046c4778f09a32650bf5'
     or cardinality(string_to_array(original, old_gate)) <> 4 then
    raise exception 'Unexpected moderation function definition. No changes applied.';
  end if;
  updated := replace(original, old_gate, new_gate);
  if body = updated then return; end if;
  if body <> original then
    raise exception 'Partial moderation migration. No changes applied.';
  end if;

  execute replace(pg_catalog.pg_get_functiondef(target), old_gate, new_gate);
  if (select prosrc from pg_catalog.pg_proc where oid = target) is distinct from updated then
    raise exception 'Moderation migration verification failed.';
  end if;
end;
$migration$;
