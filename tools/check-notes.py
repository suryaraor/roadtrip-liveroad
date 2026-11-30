"""Flag guide notes that will sound bumpy when spoken (see tools/NOTE-STYLE.md).

    python tools/check-notes.py [--lang en|te|all] [--only <id> ...]

Checks: sentences that run long, too many exact years, more than two exclamation marks,
the stock "Welcome to..." opening, direction words that are only true one way, and stock travel-brochure phrases.

With --hints it also prints style hints (not counted as issues, so older notes still pass): an inventory opening
("In Oakland stands..."), a "Today it's..." closing, a list of three or more names, and sentences all the same length.
"""
import argparse
import json
import re
import statistics
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
YEAR_EN = re.compile(r'\b(1[6-9]\d\d|20\d\d|(?:sixteen|seventeen|eighteen|nineteen|twenty)[ -](?:oh[ -])?'
                     r'(?:hundred|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|'
                     r'(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[ -](?:one|two|three|four|five|six|seven|eight|nine))?|'
                     r'one|two|three|four|five|six|seven|eight|nine))\b', re.I)
YEAR_TE = re.compile(r'(పదహారు|పదిహేడు|పద్దెనిమిది|పందొమ్మిది|రెండు వేల)\s?వందల?|\b1[6-9]\d\d\b|\b20\d\d\b')
STOCK = re.compile(r"\b(nestled|rich (?:history|heritage|tapestry)|tapestry|testament to|vibrant|bustling|hidden gem|"
                   r"boasts?|steeped in|quaint|charming|a must[- ]see|stands? as a|a slice of|step back in time)\b", re.I)
INVENTORY = re.compile(r"(?:In|On|Near|Along|At) [^.]{0,70}? (?:is|stands|sits|lies|rises)\b")
NAME_LIST = re.compile(r"(?:[A-Z][\w.'-]+(?: [A-Z][\w.'-]+)*, ){2,}(?:and )?[A-Z][\w.'-]+")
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
    m = lang == 'en' and STOCK.search(text)
    if m:
        out.append(f'stock phrase: "{m.group(0)}"')
    return out


def hints(text):
    """Softer style hints for English notes: what makes a note read like an encyclopedia, not a guide."""
    out = []
    sents = [s for s in re.split(r'(?<=[.!?])\s+', text.strip()) if s]
    if INVENTORY.match(text):
        out.append('opens with an inventory ("In X stands...") - lead with the story instead')
    if sents and re.match(r"Today,? (?:it|the|they|this|its|it's)\b", sents[-1]):
        out.append('ends on a "Today it is..." line - close on an image or the road')
    m = NAME_LIST.search(text)
    if m:
        out.append(f'list of names: "{m.group(0)[:60]}" - keep the one that matters')
    lens = [len(s.split()) for s in sents]
    if len(lens) >= 4 and statistics.pstdev(lens) < 3:
        out.append('every sentence is about the same length - vary the rhythm')
    return out


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    ap = argparse.ArgumentParser()
    ap.add_argument('--lang', default='all')
    ap.add_argument('--only', nargs='*')
    ap.add_argument('--hints', action='store_true', help='also print style hints (not counted as issues)')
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
            if a.hints and lang == 'en':
                for h in hints(text):
                    print(f'{lang} {pid}: hint: {h}')
    print(f'{bad} issue(s)')
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
