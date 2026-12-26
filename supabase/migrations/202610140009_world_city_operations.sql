-- Extend the operations registry for the 16 newly dedicated floating cities.
-- Existing scene drafts, publications, schedules and revisions remain untouched.
-- Built-in files are served by the application; this does not copy bytes into Storage.
do $$
declare city record;
begin
 for city in select * from (values
  ('toronto','多伦多'),
  ('buenos-aires','布宜诺斯艾利斯'),
  ('sao-paulo','圣保罗'),
  ('mexico-city','墨西哥城'),
  ('cairo','开罗'),
  ('cape-town','开普敦'),
  ('dubai','迪拜'),
  ('mumbai','孟买'),
  ('rome','罗马'),
  ('barcelona','巴塞罗那'),
  ('berlin','柏林'),
  ('amsterdam','阿姆斯特丹'),
  ('istanbul','伊斯坦布尔'),
  ('helsinki','赫尔辛基'),
  ('seoul','首尔'),
  ('bangkok','曼谷')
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
