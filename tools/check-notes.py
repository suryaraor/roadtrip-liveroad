"""Flag guide notes that will sound bumpy when spoken (see tools/NOTE-STYLE.md).

    python tools/check-notes.py [--lang en|te|all] [--only <id> ...]

Checks: sentences that run long, too many exact years, more than two exclamation marks,
the stock "Welcome to..." opening, and direction words that are only true one way.
"""
import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
YEAR_EN = re.compile(r'\b(1[6-9]\d\d|20\d\d|(?:sixteen|seventeen|eighteen|nineteen|twenty)[ -](?:oh[ -])?'
                     r'(?:hundred|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|'
                     r'(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[ -](?:one|two|three|four|five|six|seven|eight|nine))?|'
                     r'one|two|three|four|five|six|seven|eight|nine))\b', re.I)
YEAR_TE = re.compile(r'(పదహారు|పదిహేడు|పద్దెనిమిది|పందొమ్మిది|రెండు వేల)\s?వందల?|\b1[6-9]\d\d\b|\b20\d\d\b')
ONE_WAY = re.compile(r'\b(welcome to (?:illinois|indiana|missouri)|we just crossed|first stop over|just left)\b', re.I)


def problems(text, lang):
    out = []
    sents = [s for s in re.split(r'(?<=[.!?])\s+', text.strip()) if s]
    longest = max(sents, key=lambda s: len(s.split()), default='')
    limit = 28 if lang == 'en' else 22  # Telugu words are longer, so fewer per breath
    if len(longest.split()) > limit:
        out.append(f'long sentence ({len(longest.split())} words): {longest[:70]}...')
    years = len((YEAR_EN if lang == 'en' else YEAR_TE).findall(text))
    if years > 3:
        out.append(f'{years} exact years (keep 2-3, round the rest)')
    if text.count('!') > 2:
        out.append(f'{text.count("!")} exclamation marks')
    if lang == 'en' and re.match(r"\s*welcome to\b", text, re.I):
        out.append('opens with "Welcome to"')
    m = ONE_WAY.search(text)
    if m:
        out.append(f'only true in one direction: "{m.group(0)}"')
    return out


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    ap = argparse.ArgumentParser()
    ap.add_argument('--lang', default='all')
    ap.add_argument('--only', nargs='*')
    a = ap.parse_args()
    bad = 0
    for lang in (['en', 'te'] if a.lang == 'all' else [a.lang]):
        notes = json.loads((ROOT / f'notes-{lang}.json').read_text(encoding='utf8'))
        for pid, text in notes.items():
            if a.only and pid not in a.only:
                continue
            for p in problems(text, lang):
                print(f'{lang} {pid}: {p}')
                bad += 1
    print(f'{bad} issue(s)')
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
