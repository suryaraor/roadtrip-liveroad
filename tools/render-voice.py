"""Pre-record the guide notes with Piper, an offline neural voice (https://github.com/rhasspy/piper).

The app plays audio/<lang>/<place id>.mp3 when it exists and falls back to the phone's own voice.

    python tools/render-voice.py --voices <folder with .onnx voices> [--lang en|te|all] [--only <id>] [--force]
    python tools/render-voice.py --voices <folder> --sample "some text" --voice te_IN-maya-medium --out sample.mp3

Needs: pip install piper-tts, and ffmpeg on the PATH. Each clip records the text it was made from
(audio/<lang>/index.json: hash and note length), so an edited note is re-recorded on the next run and an unchanged one is skipped.
Then upload the new clips to the R2 bucket the apps play them from: python tools/r2.py sync
"""
import argparse
import hashlib
import json
import re
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

from piper import PiperVoice, SynthesisConfig

ROOT = Path(__file__).resolve().parent.parent
VOICE = {'en': 'en_US-lessac-high', 'te': 'te_IN-maya-medium'}
# a touch slower than the default, with a little more life in the delivery
CONFIG = {'en': dict(length_scale=1.08, noise_scale=0.6, noise_w_scale=0.8),
          'te': dict(length_scale=1.12, noise_scale=0.6, noise_w_scale=0.8)}


def speakable(text, lang):
    """Small fixes so the voice reads naturally: no symbols, paused sentences."""
    t = re.sub(r'\s+', ' ', text).strip()
    t = t.replace('&', ' and ' if lang == 'en' else ' మరియు ')
    t = re.sub(r'\s*[—–]\s*', ', ', t)          # dashes read better as a short pause
    t = t.replace('…', '.').replace('"', '').replace('“', '').replace('”', '')
    if lang == 'en':
        t = re.sub(r'\bSt\. ', 'Saint ', t)
        t = re.sub(r'\bMt\. ', 'Mount ', t)
        t = re.sub(r'\bFt\. ', 'Fort ', t)
        t = re.sub(r'(\d),(\d{3})', r'\1\2', t)
    return t


def record(voice, text, lang, out_mp3):
    cfg = SynthesisConfig(**CONFIG[lang])
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / 'a.wav'
        with wave.open(str(wav), 'wb') as w:
            voice.synthesize_wav(text, w, syn_config=cfg)
        # speech-tuned mp3: mono, 22 kHz, ~32 kbit/s (R2 holds every clip; smaller is cheaper and loads faster on the road), level-matched, a breath of silence at both ends
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(wav),
                        '-af', 'adelay=150,apad=pad_dur=0.3,loudnorm=I=-16:TP=-1.5:LRA=11',
                        '-ac', '1', '-ar', '22050', '-c:a', 'libmp3lame', '-b:a', '32k', str(out_mp3)], check=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--voices', required=True)
    ap.add_argument('--lang', default='all')
    ap.add_argument('--only')
    ap.add_argument('--force', action='store_true')
    ap.add_argument('--sample')
    ap.add_argument('--voice')
    ap.add_argument('--out')
    a = ap.parse_args()
    vdir = Path(a.voices)

    if a.sample:
        name = a.voice or VOICE['en']
        lang = 'te' if name.startswith('te') else 'en'
        record(PiperVoice.load(str(vdir / f'{name}.onnx')), speakable(a.sample, lang), lang, Path(a.out))
        print('wrote', a.out)
        return

    for lang in (['en', 'te'] if a.lang == 'all' else [a.lang]):
        notes = json.loads((ROOT / f'notes-{lang}.json').read_text(encoding='utf8'))
        out_dir = ROOT / 'audio' / lang
        out_dir.mkdir(parents=True, exist_ok=True)
        idx_path = out_dir / 'index.json'
        idx = json.loads(idx_path.read_text(encoding='utf8')) if idx_path.exists() else {}
        voice = PiperVoice.load(str(vdir / f'{VOICE[lang]}.onnx'))
        made = kept = 0
        for pid, note in notes.items():
            if a.only and pid != a.only:
                continue
            text = speakable(note, lang)
            h = hashlib.sha1(f'{VOICE[lang]}|{json.dumps(CONFIG[lang], sort_keys=True)}|{text}'.encode('utf8')).hexdigest()[:12]
            mp3 = out_dir / f'{pid}.mp3'
            if not a.force and mp3.exists() and isinstance(idx.get(pid), dict) and idx[pid].get('h') == h:
                kept += 1
                continue
            record(voice, text, lang, mp3)
            idx[pid] = {'h': h, 'n': len(note)}  # n: the note's length, so the app can tell a clip is stale
            made += 1
            print(f'{lang} {pid} {mp3.stat().st_size // 1024} KB', flush=True)
        # drop clips whose note is gone
        for pid in list(idx):
            if pid not in notes:
                (out_dir / f'{pid}.mp3').unlink(missing_ok=True)
                del idx[pid]
        idx_path.write_text(json.dumps(idx, indent=0, sort_keys=True), encoding='utf8')
        print(f'{lang}: {made} recorded, {kept} unchanged, voice {VOICE[lang]}')


if __name__ == '__main__':
    sys.exit(main())
