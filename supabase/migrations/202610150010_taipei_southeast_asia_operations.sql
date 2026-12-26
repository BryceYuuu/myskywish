-- Add Taipei and four Southeast Asian floating city scenes.
-- Existing drafts, publications, schedules and revisions remain untouched.
-- Built-in assets stay in the application; no Storage upload is needed.
do $$
declare city record;
begin
 for city in select * from (values
  ('taipei','台北'),
  ('kuala-lumpur','吉隆坡'),
  ('hanoi','河内'),
  ('jakarta','雅加达'),
  ('manila','马尼拉')
 ) as registry(id,label)
 loop
  insert into private.operations_assets(id,label,source,src,builtin) values
   ('builtin:'||city.id||'.webp',city.label||' · 夜晚','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/'||city.id||'.webp',true),
   ('builtin:'||city.id||'-day.webp',city.label||' · 白天','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/'||city.id||'-day.webp',true)
  on conflict(id) do nothing;
  insert into private.operations_scenes(id,label,defaults) values(
   city.id,city.label,jsonb_build_object(
    'nightAssetId','builtin:'||city.id||'.webp',
    'dayAssetId','builtin:'||city.id||'-day.webp',
    'theme','original','motionIntensity',1,'startsAt',null,'endsAt',null
   )
  ) on conflict(id) do nothing;
 end loop;
end $$;
