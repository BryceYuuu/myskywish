"""Store a city file's geometry in whole metres instead of decimetres (about 30% smaller once gzipped).

The island is 16 km across and about 1,000 px on screen, so a metre is a twentieth of a pixel. Coordinates
stay delta-encoded; points that round onto their neighbour are dropped, and anything left with too few
points (none in practice) is dropped with it. Building heights round to whole metres. The browser scales
the file back to decimetres when it reads it (decodeCity in src/components/city3d/city-data.ts).

Run directly to convert the files already in public/assets/city3d (files already in metres are skipped).
"""
import glob, json, os, sys


def _undo(flat):
    out = list(flat)
    for i in range(2, len(out)):
        out[i] += out[i - 2]
    return out


def _redo(points):
    flat = [v for p in points for v in p]
    return flat[:2] + [flat[i] - flat[i - 2] for i in range(2, len(flat))]


def _metres(flat, ring):
    absolute = _undo(flat)
    points = []
    for i in range(0, len(absolute), 2):
        p = (round(absolute[i] / 10), round(absolute[i + 1] / 10))
        if not points or p != points[-1]:
            points.append(p)
    if ring and len(points) > 1 and points[-1] == points[0]:
        points.pop()
    return points


def to_metres(data):
    """Convert a decoded-delta city file dict (unit decimetre, delta 1) in place; returns it."""
    if data.get("unit") == "metre":
        return data
    buildings = []
    for b in data["buildings"]:
        pts = _metres(b["p"], True)
        if len(pts) >= 3:
            buildings.append({**b, "h": round(b["h"]), "p": _redo(pts)})
    data["buildings"] = buildings
    for key in ("roads", "rivers"):
        lines = []
        for r in data[key]:
            pts = _metres(r["p"], False)
            if len(pts) >= 2:
                lines.append({**r, "p": _redo(pts)})
        data[key] = lines
    water = []
    for poly in data["water"]:
        rings = [_redo(pts) for pts in (_metres(r, True) for r in poly) if len(pts) >= 3]
        if rings:
            water.append(rings)
    data["water"] = water
    green = []
    for g in data["green"]:
        rings = [_redo(pts) for pts in (_metres(r, True) for r in g["r"]) if len(pts) >= 3]
        if rings:
            green.append({**g, "r": rings})
    data["green"] = green
    data["unit"] = "metre"
    return data


if __name__ == "__main__":
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "assets", "city3d")
    paths = sys.argv[1:] or [p for p in glob.glob(os.path.join(root, "*.json")) if not os.path.basename(p).startswith("country-")]
    before = after = count = 0
    for path in paths:
        raw = open(path, "rb").read()
        data = json.loads(raw)
        if data.get("unit") != "decimetre" or not data.get("delta"):
            continue
        out = json.dumps(to_metres(data), ensure_ascii=False, separators=(",", ":")).encode()
        open(path, "wb").write(out)
        before += len(raw); after += len(out); count += 1
    print(f"converted {count} city files: {before / 1048576:.0f} MB -> {after / 1048576:.0f} MB (uncompressed)")
