#!/usr/bin/env python3
"""Turn an OpenStreetMap Overpass export into a compact 3D-city file for the browser.

Usage:  python3 scripts/build-city-3d.py CITY_ID RAW_OVERPASS.json
        (writes public/assets/city3d/CITY_ID.json; the city's centre, radius, landmark
        labels and bridges come from src/lib/city3d-catalog.json)

Coordinates become local metres around the island centre (x east, z south),
rounded to decimetres. Buildings keep their real OSM height (or levels x 3.2 m);
untagged ones get a deterministic height from their footprint. Where OSM has no
buildings next to a street, deterministic "filler" blocks are added and marked
as such, so the prototype can show or hide them.

Map data (c) OpenStreetMap contributors, ODbL 1.0.
"""
from city_metres import to_metres
import json, math, random, re, sys

CATALOG = json.load(open(__file__.rsplit("/", 2)[0] + "/src/lib/city3d-catalog.json"))
CITY = {}                   # set from the catalog in main()
CENTER = (0.0, 0.0)
RADIUS = 1.0                # metres; the floating island's footprint
MAX_BUILDINGS = 36000       # mapped buildings kept per city
MAX_FILLER = 12000          # generated blocks per city
LAT0 = 0.0


def display_name(tags):
    """Chinese names first, so towers abroad read 帝国大厦 rather than Empire State Building."""
    name = tags.get("name:zh-Hans") or tags.get("name:zh") or tags.get("name")
    # Labels read better without parenthetical extras such as "（写字楼）" or "(Tower 2)".
    return re.sub(r"\s*[（(][^）)]*[）)]\s*", "", name).strip() if name else name


def project(lat, lng):
    return ((lng - CENTER[1]) * math.cos(LAT0) * 111320.0, -(lat - CENTER[0]) * 110540.0)


def inside(points, margin=1.0):
    return all(math.hypot(x, z) <= RADIUS * margin for x, z in points)


def simplify(points, tolerance):
    if len(points) < 4:
        return points
    def rdp(pts):
        (ax, az), (bx, bz) = pts[0], pts[-1]
        dx, dz = bx - ax, bz - az
        length = math.hypot(dx, dz) or 1e-9
        best, index = 0.0, 0
        for i in range(1, len(pts) - 1):
            px, pz = pts[i]
            d = abs(dz * px - dx * pz + bx * az - bz * ax) / length
            if d > best:
                best, index = d, i
        if best > tolerance:
            return rdp(pts[: index + 1])[:-1] + rdp(pts[index:])
        return [pts[0], pts[-1]]
    return rdp(points)


def area(points):
    return 0.5 * sum(points[i][0] * points[(i + 1) % len(points)][1] - points[(i + 1) % len(points)][0] * points[i][1] for i in range(len(points)))


def stitch(ways):
    """Joins multipolygon member ways that share endpoints into closed rings."""
    pieces = [list(w) for w in ways if len(w) >= 2]
    rings = []
    while pieces:
        current = pieces.pop()
        changed = True
        while changed and current[0] != current[-1]:
            changed = False
            for i, other in enumerate(pieces):
                if other[0] == current[-1]: current += other[1:]
                elif other[-1] == current[-1]: current += other[::-1][1:]
                elif other[-1] == current[0]: current = other + current[1:]
                elif other[0] == current[0]: current = other[::-1] + current[1:]
                else: continue
                pieces.pop(i); changed = True; break
        if math.dist(current[0], current[-1]) < 30:  # an unclosed ring would be closed straight across the map
            rings.append(current)
    return rings


def clip(points, half):
    """Sutherland-Hodgman against the square [-half, half]^2 (the island clips to its circle later)."""
    for axis, sign in ((0, 1), (0, -1), (1, 1), (1, -1)):
        if not points: break
        keep = lambda p: sign * p[axis] <= half
        out = []
        for i, cur in enumerate(points):
            prev = points[i - 1]
            if keep(cur):
                if not keep(prev): out.append(cross(prev, cur, axis, sign * half))
                out.append(cur)
            elif keep(prev): out.append(cross(prev, cur, axis, sign * half))
        points = out
    return points


def cross(a, b, axis, value):
    t = (value - a[axis]) / ((b[axis] - a[axis]) or 1e-9)
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


def ring(geometry):
    pts = [project(p["lat"], p["lon"]) for p in geometry]
    if len(pts) > 2 and pts[0] == pts[-1]:
        pts = pts[:-1]
    return pts


def number(value):
    match = re.match(r"\s*(\d+(?:\.\d+)?)", value or "")  # "5.6.3" (a typo in OSM) reads as 5.6
    return float(match.group(1)) if match else 0.0


def pack(points):
    return [round(v * 10) for p in points for v in p]


def main(city_id, source):
    global CITY, CENTER, RADIUS, LAT0
    CITY = next(c for c in CATALOG["cities"] if c["id"] == city_id)
    CENTER, RADIUS = tuple(CITY["center"]), float(CITY["radius"]); LAT0 = math.radians(CENTER[0])
    target = __file__.rsplit("/", 2)[0] + f"/public/assets/city3d/{city_id}.json"
    bridge_names = dict(CITY.get("bridges", []))  # OSM road name -> label
    # Per-city size controls (defaults keep every other city unchanged); see docs/city3d.md.
    tolerance = CITY.get("buildingTolerance", 0.8)       # footprint simplification, metres
    minor_tolerance = CITY.get("minorRoadTolerance", 1.5)
    min_minor_road = CITY.get("minMinorRoadM", 0)        # drop residential stubs shorter than this
    min_green = CITY.get("minGreenM2", 0)                # drop pocket parks and verges smaller than this
    min_water = CITY.get("minWaterM2", 0)                # drop ditches and garden ponds smaller than this (Amsterdam)
    data = json.load(open(source))
    rng = random.Random(20261022)
    buildings, roads, water, rivers, green, labels = [], [], [], [], [], []
    peaks, parts, outlines, bridges = [], [], [], {}
    half = RADIUS * 1.04
    for element in data["elements"]:
        tags = element.get("tags", {})
        if element["type"] == "node":
            if tags.get("natural") == "peak" and display_name(tags):
                x, z = project(element["lat"], element["lon"])
                if math.hypot(x, z) < RADIUS * .95:
                    peaks.append({"name": display_name(tags), "x": round(x), "z": round(z), "ele": number(tags.get("ele"))})
            continue
        groups = []  # each: list of rings, first ones outer; filled even-odd
        if element["type"] == "way" and "geometry" in element:
            groups = [[ring(element["geometry"])]]
        elif element["type"] == "relation":
            members = [m for m in element.get("members", []) if "geometry" in m]
            outer = stitch([[project(p["lat"], p["lon"]) for p in m["geometry"]] for m in members if m.get("role") == "outer"])
            inner = stitch([[project(p["lat"], p["lon"]) for p in m["geometry"]] for m in members if m.get("role") == "inner"])
            rings_ = [r[:-1] if r[0] == r[-1] else r for r in outer + inner]
            groups = [rings_] if "building" not in tags else [[r] for r in rings_[:len(outer)]]
        for rings_ in groups:
            pts = rings_[0] if rings_ else []
            if len(pts) < 2:
                continue
            if "building:part" in tags and "building" not in tags:
                if len(pts) >= 3 and inside(pts):
                    pts = simplify(pts, tolerance)
                    height = number(tags.get("height")) or number(tags.get("building:levels")) * 3.2
                    if height > 0 and abs(area(pts)) >= 20:
                        if area(pts) < 0: pts.reverse()
                        parts.append({"h": round(height, 1), "pts": pts})
                continue
            if "building" in tags:
                if len(pts) < 3 or not inside(pts):
                    continue
                pts = simplify(pts, tolerance)
                a = abs(area(pts))
                if a < 40:
                    continue
                height = number(tags.get("height")) or number(tags.get("building:levels")) * 3.2
                real = height > 0
                if not real:
                    height = min(48.0, 7.0 + math.sqrt(a) * 0.35 + rng.random() * 14.0)
                if area(pts) < 0:
                    pts.reverse()
                buildings.append({"h": round(height, 1), "p": pack(pts), **({"r": 1} if real else {})})
                outlines.append((buildings[-1], pts, display_name(tags), real))
                if display_name(tags) and height > 180:
                    cx = sum(x for x, _ in pts) / len(pts); cz = sum(z for _, z in pts) / len(pts)
                    labels.append({"name": display_name(tags), "x": round(cx), "z": round(cz), "h": round(height)})
            elif "highway" in tags:
                inner = [p for p in pts if math.hypot(*p) <= RADIUS * 0.985]
                if len(inner) < 2:
                    continue
                kind = tags["highway"].replace("_link", "")
                width = {"motorway": 22, "trunk": 20, "primary": 18, "secondary": 14, "tertiary": 11}.get(kind, 7)
                if width == 7 and min_minor_road and sum(math.dist(a, b) for a, b in zip(inner, inner[1:])) < min_minor_road:
                    continue
                roads.append({"w": width, "p": pack(simplify(inner, minor_tolerance if width == 7 else 1.5))})
                if tags.get("bridge") and tags.get("name") in bridge_names:
                    bridges.setdefault(tags["name"], []).extend(inner)
            elif "waterway" in tags:
                inner = [p for p in pts if math.hypot(*p) <= RADIUS * 0.985]
                if len(inner) >= 2:
                    rivers.append({"w": 24 if tags["waterway"] == "river" else 14, "p": pack(simplify(inner, 1.5))})
            else:
                polygon, size = [], 0.0
                for r in rings_:
                    if len(r) < 3 or min(x for x, _ in r) > half or max(x for x, _ in r) < -half or min(z for _, z in r) > half or max(z for _, z in r) < -half:
                        continue
                    r = clip(simplify(r, 2.0), half)  # open ring: a closed one collapses in RDP
                    if len(r) >= 3 and abs(area(r)) > 50:
                        polygon.append(pack(r)); size = size or abs(area(r))
                if not polygon:
                    continue
                if tags.get("natural") == "water":
                    if size >= min_water:
                        water.append(polygon)
                elif tags.get("leisure") == "garden" and (tags.get("access") == "private" or tags.get("garden:type") == "residential" or size < 1000):
                    continue  # back gardens (tens of thousands in British cities) are invisible at this scale
                elif size < min_green:
                    continue
                else:
                    green.append({"r": polygon, **({"f": 1} if tags.get("landuse") == "forest" or tags.get("natural") == "wood" else {})})

    # Outlines whose detail is mapped as building:part pieces give way to those pieces (towers like 紫峰大厦).
    def contains(poly, x, z):
        hit = False
        for (ax, az), (bx, bz) in zip(poly, poly[1:] + poly[:1]):
            if (az > z) != (bz > z) and x < ax + (z - az) / (bz - az) * (bx - ax): hit = not hit
        return hit
    replaced = set()
    cell = 50.0  # parts indexed by their first point, so each outline only looks at its neighbourhood (Barcelona has 100k+ parts)
    grid = {}
    for part in parts:
        grid.setdefault((int(part["pts"][0][0] // cell), int(part["pts"][0][1] // cell)), []).append(part)
    for building, pts, name, real in outlines:
        xs = [x for x, _ in pts]; zs = [z for _, z in pts]
        nearby = [part for i in range(int(min(xs) // cell), int(max(xs) // cell) + 1) for j in range(int(min(zs) // cell), int(max(zs) // cell) + 1) for part in grid.get((i, j), ())]
        inner = [part for part in nearby if min(xs) <= part["pts"][0][0] <= max(xs) and min(zs) <= part["pts"][0][1] <= max(zs)
                 and contains(pts, sum(x for x, _ in part["pts"]) / len(part["pts"]), sum(z for _, z in part["pts"]) / len(part["pts"]))]
        if not inner: continue
        replaced.add(id(building))
        tallest = max(part["h"] for part in inner)
        if name and tallest > 180:
            labels.append({"name": name, "x": round(sum(xs) / len(xs)), "z": round(sum(zs) / len(zs)), "h": round(tallest)})
    buildings = [b for b in buildings if id(b) not in replaced] + [{"h": part["h"], "p": pack(part["pts"]), "r": 1} for part in parts]
    print(f"building:part pieces {len(parts)} replace {len(replaced)} outlines")

    # Size budget: dense OSM cities (Manhattan maps every footprint) would make files too heavy for phones.
    # Keep tall, large and central buildings first.
    mapped = list(buildings)  # every mapped footprint still counts as occupied ground for the filler
    max_buildings = CITY.get("maxBuildings", MAX_BUILDINGS)
    if len(buildings) > max_buildings:
        def score(b):
            p = b["p"]; xs = p[0::2]; zs = p[1::2]
            cx, cz = sum(xs) / len(xs) / 10, sum(zs) / len(zs) / 10
            ring = list(zip([x / 10 for x in xs], [z / 10 for z in zs]))
            return abs(area(ring)) * (1 + b["h"] / 25) * (2 if b.get("r") else 1) / (1 + (math.hypot(cx, cz) / RADIUS) ** 2)
        before = len(buildings)
        buildings = sorted(buildings, key=score, reverse=True)[:max_buildings]
        print(f"size budget: kept {len(buildings)} of {before} buildings")

    # Deterministic filler where OSM has no buildings beside a street.
    cell = 30.0
    occupied = set()
    def mark(points, pad):
        xs = [x for x, _ in points]; zs = [z for _, z in points]
        for gx in range(int((min(xs) - pad) // cell), int((max(xs) + pad) // cell) + 1):
            for gz in range(int((min(zs) - pad) // cell), int((max(zs) + pad) // cell) + 1):
                occupied.add((gx, gz))
    for b in mapped:
        p = b["p"]; mark([(p[i] / 10, p[i + 1] / 10) for i in range(0, len(p), 2)], 12)
    # Water and green areas block filler cell by cell (even-odd scanline), not by bounding box.
    for polygon in water + [g["r"] for g in green]:
        rings_ = [[(r[i] / 10, r[i + 1] / 10) for i in range(0, len(r), 2)] for r in polygon]
        zs = [z for r in rings_ for _, z in r]
        for gz in range(int(min(zs) // cell), int(max(zs) // cell) + 1):
            zc = (gz + .5) * cell; xs = []
            for r in rings_:
                for (ax, az), (bx, bz) in zip(r, r[1:] + r[:1]):
                    if (az <= zc) != (bz <= zc):
                        xs.append(ax + (zc - az) / (bz - az) * (bx - ax))
            xs.sort()
            for x0, x1 in zip(xs[::2], xs[1::2]):
                for gx in range(int(x0 // cell), int(x1 // cell) + 1):
                    occupied.add((gx, gz))
    near_road = {}
    for road in roads:
        p = road["p"]; pts = [(p[i] / 10, p[i + 1] / 10) for i in range(0, len(p), 2)]
        for (ax, az), (bx, bz) in zip(pts, pts[1:]):
            steps = max(1, int(math.hypot(bx - ax, bz - az) // 10))
            for s in range(steps + 1):
                x = ax + (bx - ax) * s / steps; z = az + (bz - az) * s / steps
                key = (int(x // cell), int(z // cell))
                near_road[key] = min(near_road.get(key, 99), road["w"])
                occupied.add(key)  # the street itself
    fillers = 0
    for (gx, gz) in sorted(near_road, key=lambda k: math.hypot(*k)):  # centre first, so the budget keeps the core
        if fillers >= CITY.get("maxFiller", MAX_FILLER): break
        for ox, oz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            key = (gx + ox, gz + oz)
            if key in occupied:
                continue
            cx = (key[0] + .5) * cell + (rng.random() - .5) * 6; cz = (key[1] + .5) * cell + (rng.random() - .5) * 6
            if math.hypot(cx, cz) > RADIUS * 0.94:
                continue
            occupied.add(key)
            w = 12 + rng.random() * 12; d = 12 + rng.random() * 12; angle = rng.random() * .3 - .15
            corners = []
            for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                x, z = sx * w / 2, sz * d / 2
                corners.append((cx + x * math.cos(angle) - z * math.sin(angle), cz + x * math.sin(angle) + z * math.cos(angle)))
            if area(corners) < 0:
                corners.reverse()
            tall = rng.random() < .12
            buildings.append({"h": round((40 + rng.random() * 70) if tall else (9 + rng.random() * 24), 1), "p": pack(corners), "f": 1})
            fillers += 1

    # One label per landmark (multi-part towers repeat their name), plus a few district names.
    unique = {}
    for label in labels:
        if label["name"] not in unique or label["h"] > unique[label["name"]]["h"]:
            unique[label["name"]] = label
    readable = lambda name: 2 <= len(name) <= 10 and not re.fullmatch(r"[\d\s#号栋座A-Za-z-]+", name)  # skip "1", "2号楼"-style names
    if CITY.get("towerScript") == "han":  # abroad, only towers with a Chinese name (no kana, hangul or Latin-only names)
        plain = readable
        readable = lambda name: plain(name) and bool(re.search(r"[\u4e00-\u9fff]", name)) and not re.search(r"[\u3040-\u30ff\uac00-\ud7af]", name)
    skip = set(CITY.get("skipLabels", []))  # tower names that read badly on the map ("T3N塔楼")
    labels = sorted((l for l in unique.values() if l["h"] > 0 and readable(l["name"]) and l["name"] not in skip), key=lambda l: -l["h"])[:CITY.get("towerLabels", 4)]
    top = max(peaks, key=lambda p: p["ele"], default=None)
    if top and CITY.get("peak"):  # the catalog names the city's mountain (the OSM summit has its own name)
        labels.append({"name": CITY["peak"], "x": top["x"], "z": top["z"], "h": 0, "district": 1})
    taken = {l["name"] for l in labels}
    pois = data.get("pois", [])
    def locate(place):
        """[label, lat, lng] as given; [label] or [label, osm_name] is looked up among OSM's named places."""
        if len(place) == 3:
            return project(place[1], place[2])
        key = place[1] if len(place) == 2 else place[0]
        rank = {"nature": 0, "park": 1, "sight": 2, "area": 3, "landmark": 4}
        def best(match):
            found = [p for p in pois if match(p)]
            found = [(rank[p["kind"]], math.hypot(*project(p["lat"], p["lon"])), p) for p in found]
            found = [f for f in found if f[1] < RADIUS * .97]
            return project(min(found, key=lambda f: f[:2])[2]["lat"], min(found, key=lambda f: f[:2])[2]["lon"]) if found else None
        hit = best(lambda p: key in (p["name"], p["zh"]))
        if not hit:  # "西湖" also finds "西湖风景名胜区", but only among sights and nature, never a street or shop
            hit = best(lambda p: p["kind"] in ("nature", "park", "sight") and any(n and key in n for n in (p["name"], p["zh"])))
        if not hit:
            print(f"  place not found in OSM, skipped: {key}")
        return hit
    for place in CITY.get("places", []):
        name = place[0]; spot = None if name in taken else locate(place)
        if not spot: continue
        x, z = spot
        if math.hypot(x, z) < RADIUS * .97 and name not in taken:
            labels.append({"name": name, "x": round(x), "z": round(z), "h": 0, "district": 1}); taken.add(name)
    for osm_name, pts in bridges.items():
        name = bridge_names[osm_name]
        if name in taken: continue
        x = sum(p[0] for p in pts) / len(pts); z = sum(p[1] for p in pts) / len(pts)
        labels.append({"name": name, "x": round(x), "z": round(z), "h": 0, "district": 1}); taken.add(name)
    def delta(flat):
        return flat[:2] + [flat[i] - flat[i - 2] for i in range(2, len(flat))]
    for b in buildings: b["p"] = delta(b["p"])
    for r in roads + rivers: r["p"] = delta(r["p"])
    water = [[delta(r) for r in poly] for poly in water]
    for g in green: g["r"] = [delta(r) for r in g["r"]]
    out = {
        "city": CITY["name"], "id": CITY["id"], "delta": 1, "center": CENTER, "radius": RADIUS, "unit": "decimetre",
        "attribution": "© OpenStreetMap contributors (ODbL)",
        "buildings": buildings, "roads": roads, "water": water, "rivers": rivers, "green": green, "labels": labels,
        # relief 0: satellite terrain measures rooftops, so flat cities keep only their water and sea.
        "dem": {"src": f"{CITY['id']}-dem.bin", "grid": CITY["demGrid"], "relief": CITY.get("relief", 1), **({"sea": 1} if CITY.get("seaFromDem") else {})},  # from scripts/build-city-dem.mjs
    }
    json.dump(to_metres(out), open(target, "w"), ensure_ascii=False, separators=(",", ":"))  # whole metres: ~30% smaller
    real = sum(1 for b in buildings if b.get("r"))
    print(f"buildings {len(buildings)} (real height {real}, filler {fillers}), roads {len(roads)}, water {len(water)}, rivers {len(rivers)}, green {len(green)}, labels {[l['name'] for l in labels]}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
