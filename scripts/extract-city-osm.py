#!/usr/bin/env python3
"""Cut a city out of an OpenStreetMap .osm.pbf extract (e.g. Geofabrik) into the Overpass-style JSON
that build-city-3d.py reads. Use this when the public Overpass servers are overloaded.

Usage:  python3 scripts/extract-city-osm.py CITY_ID REGION.osm.pbf OUT.json
        (the bounding box comes from the city's centre and radius in src/lib/city3d-catalog.json)
Needs:  pip install osmium

Areas (buildings, water, parks, forests) come from osmium's multipolygon assembly, so relations
with many member ways (the Yangtze, Purple Mountain's forest) arrive as closed outer/inner rings.
Map data (c) OpenStreetMap contributors, ODbL 1.0.
"""
import json, math, re, sys
import osmium

ROADS = re.compile(r"^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|motorway_link|trunk_link|primary_link)$")


def wanted_area(tags):
    return ("building" in tags or "building:part" in tags or tags.get("natural") in ("water", "wood")
            or tags.get("leisure") in ("park", "garden")
            or tags.get("landuse") in ("grass", "forest", "recreation_ground", "cemetery"))


def poi_kind(tags):
    """Named things a map label can point at; the builder looks catalog place names up among them."""
    if not (tags.get("name") or tags.get("name:zh")):
        return None
    if tags.get("natural") in ("water", "peak", "bay", "beach") or tags.get("water"): return "nature"
    if tags.get("leisure") in ("park", "garden") or tags.get("boundary") == "national_park": return "park"
    if tags.get("tourism") in ("attraction", "museum", "viewpoint", "theme_park", "zoo") or "historic" in tags: return "sight"
    if tags.get("amenity") == "place_of_worship" or tags.get("man_made") == "tower": return "sight"
    if tags.get("place") in ("suburb", "quarter", "neighbourhood", "square") or tags.get("highway") == "pedestrian": return "area"
    if tags.get("railway") == "station" or tags.get("amenity") == "university": return "landmark"
    return None


class Extract(osmium.SimpleHandler):
    def __init__(self, bbox):
        super().__init__()
        self.s, self.w, self.n, self.e = bbox
        self.elements = []
        self.pois = []

    def poi(self, tags, lat, lon):
        kind = poi_kind(tags)
        if kind and self.inside(lat, lon):
            self.pois.append({"name": tags.get("name"), "zh": tags.get("name:zh-Hans") or tags.get("name:zh"), "kind": kind, "lat": round(lat, 6), "lon": round(lon, 6)})

    def inside(self, lat, lon):
        return self.s <= lat <= self.n and self.w <= lon <= self.e

    def node(self, n):
        if n.location.valid() and len(n.tags):
            self.poi(n.tags, n.location.lat, n.location.lon)
        if n.tags.get("natural") == "peak" and n.location.valid() and self.inside(n.location.lat, n.location.lon):
            self.elements.append({"type": "node", "id": n.id, "lat": n.location.lat, "lon": n.location.lon, "tags": dict(n.tags)})

    def way(self, w):
        tags = w.tags
        if tags.get("highway") == "pedestrian" and not w.is_closed():
            try:
                mid = w.nodes[len(w.nodes) // 2].location; self.poi(tags, mid.lat, mid.lon)
            except osmium.InvalidLocationError:
                pass
        if not (ROADS.match(tags.get("highway", "")) or tags.get("waterway") in ("river", "canal")):
            return
        try:
            geometry = [{"lat": p.location.lat, "lon": p.location.lon} for p in w.nodes]
        except osmium.InvalidLocationError:
            return
        if any(self.inside(p["lat"], p["lon"]) for p in geometry):
            self.elements.append({"type": "way", "id": w.id, "tags": dict(tags), "geometry": geometry})

    def area(self, a):
        tags = a.tags
        if poi_kind(tags) and "building" not in tags:
            try:
                ring = [(p.lat, p.lon) for p in next(iter(a.outer_rings()))]
                self.poi(tags, sum(x for x, _ in ring) / len(ring), sum(y for _, y in ring) / len(ring))
            except (osmium.InvalidLocationError, StopIteration):
                pass
        if not wanted_area(tags):
            return
        try:
            members = []
            for outer in a.outer_rings():
                members.append({"role": "outer", "geometry": [{"lat": p.lat, "lon": p.lon} for p in outer]})
                for inner in a.inner_rings(outer):
                    members.append({"role": "inner", "geometry": [{"lat": p.lat, "lon": p.lon} for p in inner]})
        except osmium.InvalidLocationError:
            return
        if not members:
            return
        if not any(self.inside(p["lat"], p["lon"]) for m in members for p in m["geometry"]) and not self.covers(members):
            return
        if a.from_way() and len(members) == 1:
            self.elements.append({"type": "way", "id": a.orig_id(), "tags": dict(tags), "geometry": members[0]["geometry"]})
        else:
            self.elements.append({"type": "relation", "id": a.orig_id(), "tags": dict(tags), "members": members})

    def covers(self, members):
        """A huge polygon (a river) can contain the whole box without a vertex inside it."""
        lats = [p["lat"] for m in members for p in m["geometry"]]; lons = [p["lon"] for m in members for p in m["geometry"]]
        return min(lats) < self.n and max(lats) > self.s and min(lons) < self.e and max(lons) > self.w and len(lats) > 200


def main(city_id, source, target, *more):
    """`more`: extra .osm.pbf files for cities on a border between extracts (Macau and Zhuhai)."""
    city = next(c for c in json.load(open(__file__.rsplit("/", 2)[0] + "/src/lib/city3d-catalog.json"))["cities"] if c["id"] == city_id)
    (lat, lng), r = city["center"], city["radius"] * 1.06
    dlat, dlng = r / 110540.0, r / (111320.0 * math.cos(math.radians(lat)))
    handler = Extract((lat - dlat, lng - dlng, lat + dlat, lng + dlng))
    for pbf in (source, *more):
        handler.apply_file(pbf, locations=True)
    if more:  # extracts overlap along their border
        seen = set()
        handler.elements = [el for el in handler.elements if (el["type"], el["id"]) not in seen and not seen.add((el["type"], el["id"]))]
        handler.pois = [p for p in handler.pois if (p["name"], p["lat"], p["lon"]) not in seen and not seen.add((p["name"], p["lat"], p["lon"]))]
    json.dump({"elements": handler.elements, "pois": handler.pois}, open(target, "w"), ensure_ascii=False, separators=(",", ":"))
    kinds = {}
    for el in handler.elements:
        kinds[el["type"]] = kinds.get(el["type"], 0) + 1
    print(f"{len(handler.elements)} elements {kinds}, {len(handler.pois)} named places -> {target}")


if __name__ == "__main__":
    main(*sys.argv[1:])
