"""List the stops just ahead of the car that still have no hand-written guide note.

    ROADTRIP_SHEET_URL=<Apps Script /exec URL> python tools/gaps.py [--trip <id>] [--ahead 60] [--skip 3] [--json out.json]

The car's live mile comes from the sheet. A stop is MISSING when it is included and has no note at all in a
language (the app then falls back to a one-line template), and old-style when its only English note is the
older one stored in the sheet's Note column rather than in notes-en.json. Stops closer than --skip miles are left out: the car reaches them before a
push lands. Each gap is printed with its Wikipedia title and the summary the app has, ready for research.
"""
import argparse
import json
import os
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def get(url):
    with urllib.request.urlopen(url, timeout=60) as r:
        return json.loads(r.read().decode('utf8'))


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    ap = argparse.ArgumentParser()
    ap.add_argument('--trip', help='trip id (default: the active trip seen most recently)')
    ap.add_argument('--ahead', type=float, default=60, help='how many miles ahead to look')
    ap.add_argument('--skip', type=float, default=3, help='ignore stops closer than this')
    ap.add_argument('--json', help='also write the gaps to this file')
    a = ap.parse_args()
    url = os.environ.get('ROADTRIP_SHEET_URL')
    if not url:
        sys.exit('set ROADTRIP_SHEET_URL to the Apps Script /exec URL')
    data = get(url + '?action=getData')
    trips = [t for t in data['trips'] if (a.trip and t['Trip ID'] == a.trip) or (not a.trip and t['Status'] == 'active')]
    if not trips:
        print('no active trip')
        return 0
    trip = max(trips, key=lambda t: str(t.get('Last Seen At') or ''))
    live = get(url + f"?action=live&tripId={trip['Trip ID']}")['trip']
    mile = float(live.get('Last Mile') or 0)
    en = json.loads((ROOT / 'notes-en.json').read_text(encoding='utf8'))
    te = json.loads((ROOT / 'notes-te.json').read_text(encoding='utf8'))
    gaps = []
    for p in data['places']:
        if p['Trip ID'] != trip['Trip ID'] or str(p['Include']).lower() not in ('yes', 'true'):
            continue
        m = float(p['Mile'] or 0)
        if not (mile + a.skip <= m <= mile + a.ahead):
            continue
        pid = p['Place ID']
        missing = [l for l, d in (('en', en), ('te', te)) if pid not in d and not (l == 'en' and p['Note'])]
        old = [l for l, d in (('en', en), ('te', te)) if pid not in d and l not in missing]
        if missing or old:
            gaps.append({'id': pid, 'name': p['Name'], 'kind': p['Kind'], 'mile': m, 'missing': missing, 'old': old,
                         'wikipedia': p['Wikipedia'], 'population': p['Population'], 'summary': p['Summary'],
                         'sheetNote': p['Note']})
    gaps.sort(key=lambda g: g['mile'])
    miss = sum(1 for g in gaps if g['missing'])
    print(f"{trip['Name']}: car at mile {mile:.1f} (seen {live.get('Last Seen At')}), next {a.ahead:.0f} miles: "
          f"{miss} stop(s) with no note, {len(gaps) - miss} with only the old-style English note")
    for g in gaps:
        what = ('MISSING ' + '+'.join(g['missing'])) if g['missing'] else 'old-style ' + '+'.join(g['old'])
        print(f"  {g['mile']:.1f} {g['id']} {g['name']} ({g['kind']}) {what} | {g['wikipedia']}")
    if a.json:
        Path(a.json).write_text(json.dumps({'mile': mile, 'trip': trip['Trip ID'], 'gaps': gaps}, indent=1,
                                           ensure_ascii=False), encoding='utf8')
    return 0


if __name__ == '__main__':
    sys.exit(main())
