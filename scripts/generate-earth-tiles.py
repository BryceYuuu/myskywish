"""Reproject the existing NASA texture into local Web Mercator XYZ tiles.

Requires Python 3, Pillow and NumPy. No downloads or runtime geolocation.
Run from the repository root: python3 scripts/generate-earth-tiles.py
"""
from pathlib import Path
from io import BytesIO
import hashlib
import json
import math

import numpy as np
from PIL import Image, __version__ as pillow_version


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "public/assets/earth-natural-4k.webp"
SOURCE_SHA256 = "87bab01c8784aba809c3d70929aa9ded2d81fad7bf5ef5d561013d36ce68951f"
OUT = ROOT / "public/assets/earth-tiles"
TILE_SIZE, MAX_ZOOM = 512, 3
QUALITY, METHOD = 82, 4
MERCATOR_LIMIT = math.degrees(math.atan(math.sinh(math.pi)))


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def latitude(normalized_y):
    return math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * normalized_y))))


def main():
    source_bytes = SOURCE.read_bytes()
    if sha256(source_bytes) != SOURCE_SHA256:
        raise SystemExit("Source texture checksum changed; review provenance before regenerating.")
    source = np.asarray(Image.open(SOURCE).convert("RGB"))
    height, width = source.shape[:2]
    size = TILE_SIZE * 2 ** MAX_ZOOM
    if (width, height) != (size, size // 2):
        raise SystemExit("Expected the existing 4096 x 2048 equirectangular texture.")

    # Inverse EPSG:3857 at target pixel centers. Longitude is already linear,
    # so the 4096-wide source and destination share exactly the same X centers.
    normalized_y = (np.arange(size) + .5) / size
    phi = np.arctan(np.sinh(np.pi * (1 - 2 * normalized_y)))
    source_y = np.clip((.5 - phi / np.pi) * height - .5, 0, height - 1)
    top = np.floor(source_y).astype(int)
    bottom = np.minimum(top + 1, height - 1)
    fraction = source_y - top
    projected = np.empty((size, size, 3), dtype=np.uint8)
    # Row batches avoid building multiple full-size floating-point images.
    for start in range(0, size, 64):
        stop = min(size, start + 64)
        blend = fraction[start:stop, None, None]
        projected[start:stop] = np.round(
            source[top[start:stop]] * (1 - blend) + source[bottom[start:stop]] * blend
        ).astype(np.uint8)
    world = Image.fromarray(projected)

    records, levels = [], []
    for zoom in range(MAX_ZOOM + 1):
        count = 2 ** zoom
        level = world.resize((TILE_SIZE * count, TILE_SIZE * count), Image.Resampling.LANCZOS)
        level_bytes = 0
        for x in range(count):
            for y in range(count):
                tile = level.crop((x * TILE_SIZE, y * TILE_SIZE, (x + 1) * TILE_SIZE, (y + 1) * TILE_SIZE))
                buffer = BytesIO()
                tile.save(buffer, format="WEBP", quality=QUALITY, method=METHOD)
                encoded = buffer.getvalue()
                path = OUT / str(zoom) / str(x) / f"{y}.webp"
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(encoded)
                level_bytes += len(encoded)
                records.append({
                    "path": f"{zoom}/{x}/{y}.webp", "z": zoom, "x": x, "y": y,
                    "width": TILE_SIZE, "height": TILE_SIZE,
                    "bounds": [x / count * 360 - 180, latitude((y + 1) / count),
                               (x + 1) / count * 360 - 180, latitude(y / count)],
                    "bytes": len(encoded), "sha256": sha256(encoded),
                })
        levels.append({"zoom": zoom, "tiles": count * count, "bytes": level_bytes})

    provenance = json.loads((ROOT / "public/assets/earth-natural-sources.json").read_text())
    manifest = {
        "description": "Local historical NASA Blue Marble base map, reprojected into Web Mercator XYZ tiles.",
        "source": {"path": "/assets/earth-natural-4k.webp", "sha256": SOURCE_SHA256,
                   "bytes": len(source_bytes), "width": width, "height": height,
                   "projection": "Equirectangular EPSG:4326, longitude -180..180, latitude 90..-90",
                   "provenance": "/assets/earth-natural-sources.json", "original": provenance["sources"][0]},
        "credit": provenance["credit"], "license": provenance["license"],
        "licenseUrl": provenance["licenseUrl"], "pages": provenance["pages"],
        "projection": {
            "name": "Web Mercator EPSG:3857", "scheme": "XYZ", "northLatitude": MERCATOR_LIMIT,
            "southLatitude": -MERCATOR_LIMIT, "tileSize": TILE_SIZE, "minzoom": 0, "maxzoom": MAX_ZOOM,
            "worldPixelSizeAtMaxZoom": size,
            "inverseFormula": "u=(pixelX+0.5)/worldSize; v=(pixelY+0.5)/worldSize; longitude=360*u-180; latitude=atan(sinh(pi*(1-2*v)))*180/pi",
            "sourceSampling": "sourceX=u*4096-0.5; sourceY=(0.5-latitude/180)*2048-0.5; sourceY clamped to image range; linear Y interpolation at pixel centers (X centers match source).",
            "polarLimit": "No source geography above +/-85.05112878 degrees is stored. Globe pole extensions are renderer edge extrapolation, not accurate polar imagery.",
        },
        "processing": {"pyramid": "Reproject full 4096 square first, then LANCZOS downsample and crop 512 square tiles.",
                       "format": "WebP RGB", "quality": QUALITY, "method": METHOD,
                       "pillow": pillow_version, "numpy": np.__version__,
                       "notes": "No artistic generation, no new external downloads, no weather or street-level detail; lossy recompression of the existing local texture."},
        "tileCount": len(records), "tileBytes": sum(item["bytes"] for item in records),
        "levels": levels, "tiles": records,
    }
    (OUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({"path": str(OUT), "tileCount": manifest["tileCount"], "tileBytes": manifest["tileBytes"],
                      "firstTileBytes": records[0]["bytes"], "totalBytesWithManifest": manifest["tileBytes"] + (OUT / "manifest.json").stat().st_size}))


if __name__ == "__main__":
    main()
