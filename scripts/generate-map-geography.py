"""Build local overview geography independent of wish data.

Python 3 + Shapely 2.1.2. Run explicitly; nothing downloads at app runtime.
Source: Natural Earth, public domain; pinned upstream commit and checksums below.
This is generalized overview geography, not a street/cadastral boundary database.
"""
from pathlib import Path
from collections import defaultdict
from datetime import datetime, timezone
import hashlib
import json
import math
import urllib.request
from shapely.geometry import shape, mapping, Polygon, MultiPolygon
from shapely import make_valid

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/assets/map'
CACHE = Path('/tmp/inspiration-map-assets')
COMMIT = 'ca96624a56bd078437bca8184e78163e5039ad19'
SOURCES = {
    'countries': ('ne_10m_admin_0_countries', '239eec57ac17f100a11e2536cffc56752c318b50ae765b0918ff7aab4ce8f255'),
    'admin1': ('ne_10m_admin_1_states_provinces', '22d0e3ad85eb3e27f17cabf8ba2d50e554fbc27a87796ff891d958185da62fb5'),
    'cities': ('ne_10m_populated_places_simple', 'fd3fa867a320cbd5c5b6bb5bc550afeec2939fb2cef688e508007282a55ac42f'),
}
COUNTRY_TOLERANCE = 0.13
ADMIN1_TOLERANCE = 0.13
PRECISION = 3


def encode(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'), allow_nan=False).encode('utf-8')


def load(kind):
    name, expected = SOURCES[kind]
    CACHE.mkdir(parents=True, exist_ok=True)
    path = CACHE / f'{name}.geojson'
    url = f'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/{COMMIT}/geojson/{name}.geojson'
    if not path.exists():
        with urllib.request.urlopen(url, timeout=180) as response:
            raw = response.read()
        assert hashlib.sha256(raw).hexdigest() == expected, f'Unexpected source checksum: {name}'
        path.write_bytes(raw)
    raw = path.read_bytes()
    assert hashlib.sha256(raw).hexdigest() == expected, f'Invalid cached checksum: {path}'
    return json.loads(raw)['features'], {'url': url, 'sha256': expected, 'bytes': len(raw)}


def names(p, prefix):
    result = {}
    for locale, suffix in [('zh-CN', 'zh'), ('zh-TW', 'zht'), ('en', 'en'), ('ja', 'ja')]:
        field = f'{prefix}{suffix}'
        value = p.get(field) or p.get(field.upper())
        if value and isinstance(value, str):
            result[locale] = value
    return result


def coordinates(geometry):
    if geometry['type'] == 'Polygon':
        return [point for ring in geometry['coordinates'] for point in ring]
    return [point for polygon in geometry['coordinates'] for ring in polygon for point in ring]


def circular_bounds(geometry):
    points = coordinates(geometry)
    longs = sorted(set((float(point[0]) + 360) % 360 for point in points))
    # Remove the largest empty longitude arc. Crossing bounds intentionally allow east > 180.
    gaps = [(longs[(i + 1) % len(longs)] + (360 if i == len(longs) - 1 else 0) - lng, i) for i, lng in enumerate(longs)]
    _, i = max(gaps)
    west = longs[(i + 1) % len(longs)]
    east = longs[i]
    if east < west:
        east += 360
    if west >= 180:
        west -= 360
        east -= 360
    return [round(west, 4), round(min(p[1] for p in points), 4), round(east, 4), round(max(p[1] for p in points), 4)]


def polygon_only(geom):
    if isinstance(geom, (Polygon, MultiPolygon)):
        return geom
    parts = []
    for part in getattr(geom, 'geoms', []):
        polygons = polygon_only(part)
        if isinstance(polygons, Polygon):
            parts.append(polygons)
        elif isinstance(polygons, MultiPolygon):
            parts.extend(polygons.geoms)
    return MultiPolygon(parts)


def clean_geometry(value, tolerance):
    geom = shape(value)
    if not geom.is_valid:
        geom = polygon_only(make_valid(geom))
    geom = geom.simplify(tolerance, preserve_topology=True)
    def rounded(item):
        if isinstance(item, (list, tuple)):
            return [rounded(v) for v in item]
        return round(item, PRECISION)
    result = mapping(geom)
    result = {'type': result['type'], 'coordinates': rounded(result['coordinates'])}
    # Rounding can collapse tiny coastline slivers; repair them, retaining polygonal pieces.
    repaired = shape(result)
    if not repaired.is_valid:
        repaired = polygon_only(make_valid(repaired))
        result = json.loads(json.dumps(mapping(repaired)))
    assert result['type'] in ('Polygon', 'MultiPolygon') and not repaired.is_empty
    return result


def representative(p, geom, lng_key, lat_key):
    lng, lat = p.get(lng_key), p.get(lat_key)
    if not isinstance(lng, (int, float)) or not isinstance(lat, (int, float)) or not -180 <= lng <= 180 or not -90 <= lat <= 90:
        point = shape(geom).representative_point()
        lng, lat = point.x, point.y
    return round(lng, 4), round(lat, 4)


def feature(properties, geometry):
    return {'type': 'Feature', 'id': properties['id'], 'properties': properties, 'geometry': geometry}


def collection(features):
    return {'type': 'FeatureCollection', 'features': features}


def main():
    countries_source, countries_meta = load('countries')
    admin1_source, admin1_meta = load('admin1')
    cities_source, cities_meta = load('cities')
    country_features, country_index, alpha3 = [], [], {}
    skipped_countries = []
    grouped_countries = defaultdict(list)
    for source_item in countries_source:
        source_props = source_item['properties']
        source_cc = source_props.get('ISO_A2_EH')
        if isinstance(source_cc, str) and len(source_cc) == 2 and source_cc.isalpha():
            grouped_countries[source_cc].append(source_item)
            for key in ['ADM0_A3', 'ISO_A3', 'ISO_A3_EH', 'GU_A3']:
                if source_props.get(key) and source_props[key] != '-99':
                    alpha3[source_props[key]] = source_cc
        else:
            skipped_countries.append({'name': source_props.get('NAME_EN'), 'sourceCode': source_cc})
    merged_sources = []
    for cc, items in grouped_countries.items():
        # Several source features share an ISO_A2_EH (e.g. France and Clipperton).
        # Keep all their geometry under one stable country ID and use the main feature's label.
        main_feature = max(items, key=lambda item: shape(item['geometry']).area)
        polygons = []
        for source_item in items:
            geometry = source_item['geometry']
            polygons.extend(geometry['coordinates'] if geometry['type'] == 'MultiPolygon' else [geometry['coordinates']])
        merged_sources.append({'properties': main_feature['properties'], 'geometry': {'type': 'MultiPolygon', 'coordinates': polygons}})
    for item in merged_sources:
        p = item['properties']
        cc = p.get('ISO_A2_EH')
        if not isinstance(cc, str) or len(cc) != 2 or not cc.isalpha():
            skipped_countries.append({'name': p.get('NAME_EN'), 'sourceCode': cc})
            continue
        lng, lat = representative(p, item['geometry'], 'LABEL_X', 'LABEL_Y')
        localized = names(p, 'NAME_')
        props = {'id': f'country-{cc}', 'name': localized.get('zh-CN') or p['NAME_EN'], 'nameEn': p['NAME_EN'], 'country': cc, 'lat': lat, 'lng': lng, 'bounds': circular_bounds(item['geometry']), 'names': localized}
        country_index.append(props)
        country_features.append(feature(props, clean_geometry(item['geometry'], COUNTRY_TOLERANCE)))
        for key in ['ADM0_A3', 'ISO_A3', 'ISO_A3_EH', 'GU_A3']:
            if p.get(key) and p[key] != '-99':
                alpha3[p[key]] = cc
    codes = {p['country'] for p in country_index}
    assert len(codes) == len(country_index), 'Duplicate country identifiers'
    admin1, cities = defaultdict(list), defaultdict(list)
    skipped_admin1 = skipped_cities = 0
    for item in admin1_source:
        p = item['properties']
        cc = p.get('iso_a2')
        if cc not in codes:
            cc = alpha3.get(p.get('adm0_a3'))
        if cc not in codes:
            skipped_admin1 += 1
            continue
        lng, lat = representative(p, item['geometry'], 'longitude', 'latitude')
        localized = names(p, 'name_')
        props = {'id': p['adm1_code'], 'name': localized.get('zh-CN') or p.get('name') or p['adm1_code'], 'nameEn': p.get('name_en') or p.get('name') or p['adm1_code'], 'country': cc, 'lat': lat, 'lng': lng, 'bounds': circular_bounds(item['geometry']), 'names': localized}
        admin1[cc].append(feature(props, clean_geometry(item['geometry'], ADMIN1_TOLERANCE)))
    for item in cities_source:
        p = item['properties']
        cc = p.get('iso_a2')
        if cc not in codes:
            cc = alpha3.get(p.get('adm0_a3'))
        if cc not in codes:
            skipped_cities += 1
            continue
        city = {'id': f"ne-{p['ne_id']}", 'name': p['name'], 'nameEn': p['name'], 'country': cc, 'lat': round(p['latitude'], 5), 'lng': round(p['longitude'], 5), 'population': p['pop_max'], 'rank': p['scalerank'], 'names': {'en': p['name']}}
        # This simple source has adm1name but no adm1_code. Do not invent a region join.
        cities[cc].append(city)
    OUT.mkdir(parents=True, exist_ok=True)
    files = {}
    def write(relative, value):
        path = OUT / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        raw = encode(value)
        path.write_bytes(raw)
        files[relative] = {'bytes': len(raw), 'sha256': hashlib.sha256(raw).hexdigest()}
    write('countries.geojson', collection(country_features))
    write('country-index.json', sorted(country_index, key=lambda p: p['country']))
    for cc in sorted(codes):
        write(f'admin1/{cc}.geojson', collection(sorted(admin1[cc], key=lambda f: f['properties']['id'])))
        write(f'cities/{cc}.json', sorted(cities[cc], key=lambda p: (p['rank'], -p['population'], p['id'])))
    manifest = {
        'source': 'Natural Earth', 'license': 'public domain', 'licenseUrl': 'https://www.naturalearthdata.com/about/terms-of-use/',
        'repository': 'https://github.com/nvkelso/natural-earth-vector', 'commit': COMMIT,
        'sourceFiles': {'countries': countries_meta, 'admin1': admin1_meta, 'cities': cities_meta},
        'generatedAt': datetime.now(timezone.utc).isoformat(),
        'build': {'script': 'scripts/generate-map-geography.py', 'shapely': '2.1.2', 'countryToleranceDegrees': COUNTRY_TOLERANCE, 'admin1ToleranceDegrees': ADMIN1_TOLERANCE, 'coordinatePrecision': PRECISION},
        'counts': {'countries': len(country_index), 'admin1': sum(map(len, admin1.values())), 'cities': sum(map(len, cities.values()))},
        'excluded': {'countryFeaturesWithoutTwoLetterCode': skipped_countries, 'admin1WithoutMatchedCountry': skipped_admin1, 'citiesWithoutMatchedCountry': skipped_cities},
        'notes': ['Natural Earth source uses generalized de facto geography; source boundaries are not an official legal or cadastral interpretation.', 'Zero wish counts do not remove geographic entries.', 'Bounds use the shortest longitude arc and may have east > 180 at the antimeridian.', 'Country bounds include overseas components; camera UX may choose a source label-centered view.', 'Populated places simple has no reliable admin1 code or translated names. No regionId or translated city names are inferred.', 'Each country has an admin1 and city file, including empty arrays/collections where the source has no entries.', 'Overview boundary simplification preserves each geometry topology before rounding; precision repair retains polygonal pieces. Street detail comes from the separate map tile source.'],
        'files': files,
    }
    write('sources.json', manifest)
    total = sum(item['bytes'] for item in files.values())
    print(json.dumps({'counts': manifest['counts'], 'countryBytes': files['countries.geojson']['bytes'], 'totalBytes': total, 'admin1Bytes': sum(v['bytes'] for k,v in files.items() if k.startswith('admin1/')), 'cityBytes': sum(v['bytes'] for k,v in files.items() if k.startswith('cities/'))}, indent=2))


if __name__ == '__main__':
    main()
