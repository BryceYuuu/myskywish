-- Huai’an: Jiangsu floating city and its Natural Earth representative location.
-- The source catalog uses the historical name Huaiyin for this same point.
-- Additive only: existing publications, drafts and revisions remain untouched.
insert into private.locations(id,name,country,country_name,latitude,longitude,level) values
 ('cn-huaian','淮安','CN','中华人民共和国',33.58195,119.02804,'city')
on conflict(id) do nothing;

insert into private.operations_assets(id,label,source,src,builtin) values
 ('builtin:huaian.webp','淮安 · 夜晚','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/huaian.webp',true),
 ('builtin:huaian-day.webp','淮安 · 白天','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/huaian-day.webp',true)
on conflict(id) do nothing;

insert into private.operations_scenes(id,label,defaults) values(
 'huaian','淮安',jsonb_build_object(
  'nightAssetId','builtin:huaian.webp',
  'dayAssetId','builtin:huaian-day.webp',
  'theme','original','motionIntensity',1,'startsAt',null,'endsAt',null
 )
)
on conflict(id) do nothing;
