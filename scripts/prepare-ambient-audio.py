#!/usr/bin/env python3
"""Reproduce eight local, licensed nature loops; requires Python 3 + FFmpeg.

No application code is copied from Blanket. Originals remain in a temporary
cache, verified against pinned SHA-256 values before processing.
"""
import argparse
from array import array
import hashlib
import json
import math
import pathlib
import re
import shutil
import subprocess
import tempfile
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
REVISION = '775f2a767230a9681850d1b1e085be58656f1382'
BASE = f'https://raw.githubusercontent.com/rafaelmardojai/blanket/{REVISION}/data/resources/sounds/'
BY = 'https://creativecommons.org/licenses/by/4.0/'
ZERO = 'https://creativecommons.org/publicdomain/zero/1.0/'
SOURCES = [
    ('rain', 'rain', 'rain ambience', 'alex36917', 'https://freesound.org/people/alex36917/sounds/524605/', 'CC BY 4.0', BY, 'Porrumentzio', 'b84c1daf259a24283be40b7663656d17676df4eb60c1e0332820570db891848a'),
    ('ocean', 'waves', 'oceanwavescrushing.wav', 'Luftrum', 'https://freesound.org/people/Luftrum/sounds/48412/', 'CC BY 4.0', BY, 'Porrumentzio', '20e1aec7c7542f71645275871650881ea33bc92bd9816b243ea920bb1daa51a0'),
    ('stream', 'stream', 'stream2.wav', 'gluckose', 'https://freesound.org/people/gluckose/sounds/333987/', 'CC0 1.0', ZERO, None, 'ce372c5db561168636647dd7d4aac39ef1785ae5d415ad0e589186ce1b7c5796'),
    ('forest', 'birds', 'Wood Thrush in Morning Shawnee Forest May 27 2012.wav', 'kvgarlic', 'https://freesound.org/people/kvgarlic/sounds/156826/', 'CC0 1.0', ZERO, 'Porrumentzio', 'e59b19c2a377d5835d07e7ec8f8c876b9f40ae7f703738b55d616ef96a1638b2'),
    ('wind', 'wind', 'Wind blowing in a field in Texas, USA', 'felix.blume', 'https://freesound.org/people/felix.blume/sounds/217506/', 'CC0 1.0', ZERO, 'Porrumentzio', 'cfdc81be69cd5f434ebfeb708bdf094725f3052d76691f550ff0e10eee3e32d2'),
    ('night', 'summer-night', 'Crickets Chirping At Night', 'Lisa Redfern', 'https://soundbible.com/2083-Crickets-Chirping-At-Night.html', 'Public Domain', 'https://soundbible.com/2083-Crickets-Chirping-At-Night.html', None, '2eb2efb8f5c6733e74dc8546f2ecfac40407e8242a9eed96a72e0fc68790ac6f'),
    ('fire', 'fireplace', 'Fireplace', 'ezwa', 'https://soundbible.com/1543-Fireplace.html', 'Public Domain', 'https://soundbible.com/1543-Fireplace.html', None, 'a6395379a32c2dc30dd870c4571ded4a5311435aacfe354b3a82a9b3ab98620b'),
    ('thunder', 'storm', 'Infinite Storm.wav', 'digifishmusic', 'https://freesound.org/people/digifishmusic/sounds/41739/', 'CC BY 4.0', BY, 'Porrumentzio', '7e2a9bee62273b1deb169b6f7a308b70ead6ae450d3f6c75b854a44e4bef7b5a'),
]
RATE, CHANNELS, FADE, SECONDS = 32000, 2, 1.5, 60

def sha(data):
    return hashlib.sha256(data).hexdigest()

def run(command, **kwargs):
    return subprocess.run(command, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE, **kwargs)

def crossfade(left, right, frames):
    """Equal-power overlap of genuine recorded samples, retaining event variance."""
    samples = frames * CHANNELS
    output = array('f', left[:-samples])
    for frame in range(frames):
        phase = frame / (frames - 1) * math.pi / 2
        a, b = math.cos(phase), math.sin(phase)
        for channel in range(CHANNELS):
            output.append(left[len(left)-samples+frame*CHANNELS+channel]*a + right[frame*CHANNELS+channel]*b)
    output.extend(right[samples:])
    return output

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=pathlib.Path, default=pathlib.Path(tempfile.gettempdir())/'inspiration-blanket-audio')
    args = parser.parse_args()
    ffmpeg = shutil.which('ffmpeg') or '/opt/homebrew/bin/ffmpeg'
    output = ROOT/'public/audio'
    output.mkdir(parents=True, exist_ok=True)
    args.cache.mkdir(parents=True, exist_ok=True)
    records = []
    for sound_id, name, title, author, original, license_name, license_url, editor, expected_sha in SOURCES:
        source = args.cache/f'{name}.ogg'
        url = BASE + name + '.ogg'
        if not source.exists():
            with urllib.request.urlopen(url, timeout=45) as response:
                data = response.read(15 * 1024 * 1024 + 1)
            if len(data) > 15 * 1024 * 1024:
                raise ValueError(f'Oversized source: {sound_id}')
            source.write_bytes(data)
        data = source.read_bytes()
        if sha(data) != expected_sha or not data.startswith(b'OggS'):
            raise ValueError(f'Source integrity mismatch: {sound_id}')
        decoded = run([ffmpeg, '-v','error','-i',str(source),'-t',str(SECONDS+FADE),'-ar',str(RATE),'-ac',str(CHANNELS),'-f','f32le','pipe:1']).stdout
        samples = array('f'); samples.frombytes(decoded)
        # A short recording is repeated with overlaps, not stretched or synthesized.
        source_frames = len(samples)//CHANNELS
        required = int((SECONDS+FADE)*RATE)*CHANNELS
        timeline = array('f', samples)
        while len(timeline) < required:
            timeline = crossfade(timeline, samples, int(FADE*RATE))
        timeline = timeline[:required]
        fade_samples = int(FADE*RATE)*CHANNELS
        # Rotate away the head, then crossfade the tail into that head. The last
        # blended sample naturally precedes the first sample of the next loop.
        tail_head = crossfade(timeline[-fade_samples:], timeline[:fade_samples], int(FADE*RATE))
        loop = timeline[fade_samples:-fade_samples] + tail_head
        assert len(loop) == SECONDS*RATE*CHANNELS
        raw = args.cache/f'{sound_id}-loop.f32'
        raw.write_bytes(loop.tobytes())
        input_args = ['-f','f32le','-ar',str(RATE),'-ac',str(CHANNELS),'-i',str(raw)]
        measured = run([ffmpeg,'-hide_banner',*input_args,'-af','loudnorm=I=-25:TP=-4:LRA=11:print_format=json','-f','null','-']).stderr.decode()
        loudness = json.loads(re.search(r'\{\s*"input_i".*?\}', measured, re.S).group())
        # Constant gain preserves variance and the circular seam; no dynamic gate.
        gain = min(-25-float(loudness['input_i']), -4-float(loudness['input_tp']))
        target = output/f'{sound_id}.mp3'
        run([ffmpeg,'-v','error','-y',*input_args,'-af',f'volume={gain:.5f}dB','-c:a','libmp3lame','-b:a','96k','-ar',str(RATE),'-ac',str(CHANNELS),'-write_xing','1','-map_metadata','-1',str(target)])
        encoded = target.read_bytes()
        records.append(dict(id=sound_id,title=title,author=author,source=original,license=license_name,licenseUrl=license_url,blanketEditor=editor,download=url,sourceSha256=expected_sha,sourceBytes=len(data),selectedSourceSeconds=source_frames/RATE,path=f'/audio/{sound_id}.mp3',bytes=len(encoded),sha256=sha(encoded),seconds=SECONDS,rate=RATE,channels=CHANNELS,bitrate=96000,constantGainDb=round(gain,5)))
        raw.unlink()
        print(f'{sound_id}: {len(encoded):,} bytes / {SECONDS}s', flush=True)
    write_metadata(output, records, ffmpeg)

def write_metadata(output, records, ffmpeg):
    # The three mastered tracks are checked in separately from the nature recordings.
    music = []
    for sound_id, title, gain in [
        ('christmas', 'Silent Night (Felt Piano & Music Box Instrumental)', None),
        ('christmas-sleigh', 'Sleigh Bell Swing', -2.65),
        ('christmas-snow', 'Lanterns in the Snow', -3.45),
    ]:
        mp3 = output/f'{sound_id}.mp3'
        data = mp3.read_bytes()
        arrangement = sound_id == 'christmas'
        track = dict(id=sound_id, title=title,
                     author='Inspiration Planet (arr. Franz Xaver Gruber, 1818)' if arrangement else 'Inspiration Planet / OpenAI Sound',
                     source='/audio/credits.txt', license='CC0 1.0 / Public Domain' if arrangement else 'Project soundtrack',
                     licenseUrl=ZERO if arrangement else '/audio/credits.txt', blanketEditor=None,
                     path=f'/audio/{mp3.name}', bytes=len(data), sha256=sha(data),
                     seconds=SECONDS, rate=RATE, channels=CHANNELS, bitrate=96000)
        if gain is not None:
            track['constantGainDb'] = gain
        music.append(track)
    sounds = music + records
    manifest = dict(blanketRevision=REVISION,blanketLicensing=f'https://github.com/rafaelmardojai/blanket/blob/{REVISION}/SOUNDS_LICENSING.md',processing='Blanket nature recordings only: trim; repeat short sources with 1.5s equal-power crossfades; circular 1.5s tail/head crossfade; constant gain toward -25 LUFS limited to -4 dBTP; 32 kHz stereo MP3 96 kbps with gapless metadata. No synthesized sounds.',generatedWith=run([ffmpeg,'-version']).stdout.decode().splitlines()[0],totalBytes=sum(item['bytes'] for item in sounds),sounds=sounds)
    (output/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
    credits = ['灵感星球 · 音乐与自然声 / Inspiration Planet · Music & nature', '', 'These recordings are individually licensed; their use does not imply endorsement by the authors.', f'Audio files supplied by Blanket at revision {REVISION}:', manifest['blanketLicensing'], '', 'Modifications for this site: '+manifest['processing'], 'Short original excerpts (especially wind, fire and thunder) repeat within the one-minute loop.', 'Infinite Storm is already a crossfaded storm remix by digifishmusic; it is not a newly synthesized sound.', 'The Blanket application code is not included. Its GPL application license is distinct from the audio licenses listed below.', '']
    for item in records:
        credits += [f"{item['id']} — {item['title']}", f"Author: {item['author']}",f"Original page: {item['source']}",f"License: {item['license']} — {item['licenseUrl']}"]
        if item['blanketEditor']:
            credits += [f"Blanket audio editing: {item['blanketEditor']} — https://github.com/Porrumentzio"]
        credits += [f"Pinned audio: {item['download']}", f"Source SHA-256: {item['sourceSha256']}", 'Modifications: see common processing description above.', '']
    credits += [f"christmas — {music[0]['title']}",
                'Composition: Franz Xaver Gruber (1818, Public Domain)',
                'Arrangement & rendering: Inspiration Planet (original 60s seamless stereo arrangement mastered to -25 LUFS / -4 dBTP, 32 kHz stereo MP3 96 kbps)',
                f'License: CC0 1.0 / Public Domain — {ZERO}',
                f"Output SHA-256: {music[0]['sha256']}", '']
    for item in music[1:]:
        credits += [f"{item['id']} — {item['title']}",
                    'Project soundtrack for Inspiration Planet. Original instrumental generated with OpenAI Sound.',
                    'Loop edit using a matching phrase from the same track. Constant gain toward -25 LUFS.',
                    '60 s, 32 kHz stereo MP3 at 96 kbps with gapless metadata.',
                    f"Output SHA-256: {item['sha256']}", '']
    (output/'credits.txt').write_text('\n'.join(credits)+'\n')
    print(f'Total {manifest["totalBytes"]:,} bytes')

if __name__ == '__main__':
    main()
