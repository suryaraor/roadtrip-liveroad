"""Keeps the guide's recordings in the Cloudflare R2 bucket "roadtrip-audio", which serves them to both apps
(Roadtrip LiveRoad and USA Tour Guide) at AUDIO_HOST in i18n.js.

The recordings are made in audio/<lang>/<place id>.mp3 by tools/render-voice.py; the bucket holds them under the
same path. The mp3 files are not in git (too many, too big for GitHub Pages); audio/<lang>/index.json, which tells
the app which clips exist, is. audio/r2-uploaded.json records the MD5 of every clip in the bucket, so a sync only
sends clips that are new or re-recorded, from any computer.

    python tools/r2.py sync          # upload new or changed clips, delete clips whose note is gone
    python tools/r2.py sync --dry    # only show what would change

Needs wrangler (npm install -g wrangler) logged in to the Cloudflare account that owns the bucket (wrangler login).
"""
import hashlib
import json
import shutil
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BUCKET = 'roadtrip-audio'
DONE = ROOT / 'audio' / 'r2-uploaded.json'


def wrangler(*args):
    exe = shutil.which('wrangler') or shutil.which('wrangler.cmd')
    if not exe:
        sys.exit('wrangler not found: npm install -g wrangler, then wrangler login')
    r = subprocess.run([exe, 'r2', 'object', *args, '--remote'], capture_output=True, text=True, encoding='utf8')
    return r.returncode == 0, (r.stderr or r.stdout)[-300:]


def sync(dry):
    done = json.loads(DONE.read_text(encoding='utf8')) if DONE.exists() else {}
    listed, up = {}, []
    for lang in ('en', 'te'):
        idx_path = ROOT / 'audio' / lang / 'index.json'
        listed[lang] = json.loads(idx_path.read_text(encoding='utf8')) if idx_path.exists() else {}
        for pid in listed[lang]:
            f = ROOT / 'audio' / lang / f'{pid}.mp3'
            key = f'audio/{lang}/{pid}.mp3'
            if f.exists():
                md5 = hashlib.md5(f.read_bytes()).hexdigest()
                if done.get(key) != md5:
                    up.append((key, f, md5))
            elif key not in done:
                print(f'  missing here and not in the bucket: {key} (record it with render-voice.py)')
    # only clips whose note left index.json are deleted; a clip that is just not on this computer stays
    gone = [k for k in done if k.split('/')[1] in listed and k.split('/')[2][:-4] not in listed[k.split('/')[1]]]
    print(f'{len(up)} to upload, {len(gone)} to delete, {len(done)} in the bucket')
    if dry:
        return 0

    def put(item):
        key, f, md5 = item
        ok, err = wrangler('put', f'{BUCKET}/{key}', '--file', str(f), '--content-type', 'audio/mpeg',
                           '--cache-control', 'public, max-age=86400')
        return key, md5, ok, err

    failed = 0
    with ThreadPoolExecutor(8) as pool:
        for i, (key, md5, ok, err) in enumerate(pool.map(put, up), 1):
            if ok:
                done[key] = md5
            else:
                failed += 1
                print(f'  FAILED {key}: {err.strip()}')
            if i % 50 == 0:
                DONE.write_text(json.dumps(done, indent=0, sort_keys=True), encoding='utf8')
                print(f'  {i}/{len(up)}', flush=True)
    for key in gone:
        ok, err = wrangler('delete', f'{BUCKET}/{key}')
        if ok:
            done.pop(key, None)
        else:
            failed += 1
            print(f'  FAILED delete {key}: {err.strip()}')
    DONE.write_text(json.dumps(done, indent=0, sort_keys=True), encoding='utf8')
    print(f'uploaded {len(up) - failed if failed <= len(up) else 0}, deleted {len(gone)}, {failed} failed; commit audio/r2-uploaded.json')
    return 1 if failed else 0


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    a = sys.argv[1:]
    if a[:1] == ['sync']:
        sys.exit(sync('--dry' in a))
    sys.exit(__doc__)
