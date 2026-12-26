-- Add Jiangsu, Northeast China, UK/US and three new-country floating city scenes.
-- Existing drafts, publications, schedules and revisions remain untouched.
-- Built-in assets stay in the application; no Storage upload is needed.
-- IP-based placement can now resolve these canonical city IDs. Keep the hosted
-- foreign-key registry in sync before any wish is published from these cities.
insert into private.locations(id,name,country,country_name,latitude,longitude,level) values
 ('gb-edinburgh','爱丁堡','GB','英国',55.94833,-3.21909,'city'),
 ('gb-manchester','曼彻斯特','GB','英国',53.50236,-2.24993,'city'),
 ('gr-athens','雅典','GR','希腊',37.98527,23.73137,'city')
on conflict(id) do nothing;

do $$
declare city record;
begin
 for city in select * from (values
  ('nanjing','南京'),
  ('suzhou','苏州'),
  ('shenyang','沈阳'),
  ('harbin','哈尔滨'),
  ('edinburgh','爱丁堡'),
  ('manchester','曼彻斯特'),
  ('los-angeles','洛杉矶'),
  ('chicago','芝加哥'),
  ('boston','波士顿'),
  ('lisbon','里斯本'),
  ('athens','雅典'),
  ('auckland','奥克兰')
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
