"""Rebuild local Chinese homepage faces after npm ci.
Run with Python 3, fonttools==4.69.1 and brotli==1.2.1. Keep the printed
unicode ranges and sizes in sync with ui-theme.css / hero-slogan.css.
"""
import json
from pathlib import Path
from shutil import copyfile

from fontTools import subset
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'node_modules/@fontsource/noto-serif-sc'
OUTPUT = ROOT / 'src/components/fonts'
FAMILY = 'SkyWish Serif'


def shapes(font, points):
    glyphs = font.getGlyphSet()
    result = {}
    for scalar in points:
        name = font.getBestCmap()[scalar]
        pen = DecomposingRecordingPen(glyphs)
        glyphs[name].draw(pen)
        result[scalar] = pen.value, font['hmtx'][name]
    return result


def build(weight, text, style, family=FAMILY):
    points = sorted(set(map(ord, text)))
    font = TTFont(SOURCE / f'files/noto-serif-sc-chinese-simplified-{weight}-normal.woff2',
                  recalcTimestamp=False)
    reference = shapes(font, points)
    options = subset.Options()
    options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14, 16, 17]
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(unicodes=points)
    subsetter.subset(font)

    # Preserve source copyright and license. Assign new names to both styles.
    postscript = family.replace(' ', '') + '-' + style
    full = family + ' ' + style
    names = {1: family if weight == 400 else full, 2: 'Regular', 3: postscript + '-1.0',
             4: full, 6: postscript, 16: family, 17: style}
    for key, value in names.items():
        font['name'].removeNames(nameID=key)
        font['name'].setName(value, key, 3, 1, 0x409)
    path = OUTPUT / (family.lower().replace(' ', '-') + f'-{weight}.woff2')
    font.flavor = 'woff2'
    font.save(path)

    result = TTFont(path)
    assert result['OS/2'].usWeightClass == weight
    assert set(result.getBestCmap()) == set(points)
    assert result['name'].getDebugName(6) == postscript
    assert shapes(result, points) == reference, 'Changed outlines or horizontal metrics'
    print(path.name, path.stat().st_size, 'bytes', ','.join(f'U+{p:04X}' for p in points))


def city_labels():
    # Same 400 face as the district labels and the two Chinese arrival captions.
    text = '爱丁堡王子街起风了，挑条格纹围巾吧。首尔南山的同心锁上，你想写谁的名字？'
    for city in ('gb-edinburgh', 'kr-seoul'):
        source = ROOT / f'public/assets/city3d/{city}.json'
        text += ''.join(row['name'] for row in json.loads(source.read_text())['labels'] if row.get('district'))
    build(400, text, 'Regular', 'SkyWish City Serif')


if __name__ == '__main__':
    # CSS requests 450 for the opening words, resolved to the existing 400 face.
    build(400, '让你的想法在世界上写在纸灯上，放给愿意回应的人', 'Regular')
    build(600, '灵感星球', 'SemiBold')
    city_labels()
    copyfile(SOURCE / 'LICENSE', OUTPUT / 'SkyWishSerif-OFL.txt')
