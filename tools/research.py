"""Gather a research packet for guide notes: more than Wikipedia (see tools/NOTE-STYLE.md, "Research").

    python tools/research.py --name "Council Grove, Kansas" --lat 38.66 --lng -96.49 [--wiki "Council Grove, Kansas"]
    python tools/research.py --batch stops.json [--out packets/]      # [{"id", "name", "lat", "lng", "wikipedia", "state"}]

For each place it collects:
  1. the Wikipedia article (history sections, not demographics or lists);
  2. pages Wikipedia links to on trusted history sites (state encyclopedias, the National Park Service, ...);
  3. the historical markers within --miles of the place on HMdb.org, with the full text of the --markers best ones.
Every block starts with its URL, so the note's sources can be written to sources.json.
Needs the scrape venv (trafilatura + Crawl4AI): ~/.venvs/scrape/Scripts/python.exe tools/research.py ...
HMdb and the state encyclopedias refuse plain downloads, so their pages are rendered in headless Chromium.
"""
import argparse
import asyncio
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

UA = 'roadtrip-notes/1.0 (guide-note research; personal project)'
GOOD = ('kshs.org/kansapedia', 'encyclopediaofarkansas.net', 'coloradoencyclopedia.org', 'tshaonline.org',
        'historicmissouri.org', 'okhistory.org', 'nps.gov', 'npgallery.nps.gov', 'tennesseeencyclopedia.net',
        'encyclopediaofalabama.org', 'georgiaencyclopedia.org', 'ohiohistorycentral.org', 'in.gov/history',
        'illinoishistory', 'historynet', 'atlasobscura.com', 'history.state', 'hmdb.org/m.asp')
DROP_SECTIONS = ('See also', 'References', 'Notes', 'External', 'Further', 'Climate', 'Demographics', 'Education',
                 'Sports', 'Notable people', 'Media', 'Infrastructure', 'Government', 'Bibliography', 'Sources')


def wiki_api(**q):
    q = urllib.parse.urlencode({'format': 'json', 'redirects': 1, **q})
    req = urllib.request.Request('https://en.wikipedia.org/w/api.php?' + q, headers={'User-Agent': UA})
    for tries in range(1, 7):  # Wikipedia answers 429 when asked too fast: wait and try again
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return next(iter(json.loads(r.read().decode('utf8'))['query']['pages'].values()))
        except urllib.error.HTTPError as e:
            if e.code != 429 or tries == 6:
                raise
            time.sleep(int(e.headers.get('Retry-After') or 0) or 10 * tries)


def wikipedia(title):
    """History-relevant article text and links to trusted sites."""
    page = wiki_api(action='query', prop='extracts|extlinks', explaintext=1, titles=title, ellimit=500)
    out, keep = [], True
    for line in (page.get('extract') or '').splitlines():
        if line.startswith('== ') and not line.startswith('=== '):
            keep = not any(w in line for w in DROP_SECTIONS)
        if keep and line.strip():
            out.append(line)
    links = []
    for l in page.get('extlinks', []):
        u = l.get('*') or l.get('url') or ''
        path = urllib.parse.urlparse(u).path.strip('/')
        if ('web.archive.org' in u or not any(g in u for g in GOOD) or u.lower().endswith('.pdf')
                or not path or path.upper() == 'NRHP' or 'entry-detail.aspx' in u):  # site roots and dead old encyclopedia links
            continue
        if u not in links:
            links.append(u)
    return page.get('title', title), '\n'.join(out), links


def hmdb_list(md):
    """(title, url, town) for each marker row of an HMdb results page in markdown."""
    rows = []
    for m in re.finditer(r'► ([^—\n]+?) — (?:[^\[\n]* — )?\[([^\]]+)\]\((https://www\.hmdb\.org/m\.asp\?m=\d+)\)', md):
        rows.append((m.group(2).strip(), m.group(3), m.group(1).split(',')[-1].strip()))
    return rows


def hmdb_text(md):
    """The inscription (single-paragraph version) and location line of an HMdb marker page."""
    lines = md.splitlines()
    ins = loc = ''
    for i, l in enumerate(lines):
        if l.strip().startswith('Inscription.') and not ins:
            ins = next((x.strip() for x in lines[i + 1:i + 4] if x.strip()), '')
        if l.startswith('Location.') and not loc:
            loc = re.sub(r'\[[^\]]*\]\([^)]*\)', '', l).strip()
    return f'{ins}\n{loc}'.strip()


def page_text(md):
    """Main text of a rendered page: drop navigation-ish lines (links only, very short)."""
    keep = []
    for l in md.splitlines():
        t = re.sub(r'\[([^\]]*)\]\([^)]*\)', r'\1', l).strip(' *#|')
        if len(t) > 150 and not t.startswith('!'):
            keep.append(t)
    return '\n'.join(keep)


async def research(places, miles, n_markers, max_chars):
    from crawl4ai import AsyncWebCrawler

    async with AsyncWebCrawler(verbose=False) as c:
        async def render(url):
            r = await c.arun(url=url)
            md = r.markdown
            return getattr(md, 'raw_markdown', None) or str(md or '')

        for p in places:
            short = p['name'].split(',')[0].strip()
            blocks = []
            wtitle = p.get('wikipedia') or p['name']
            try:
                title, text, links = wikipedia(wtitle)
                # A bare title ("Adrian", "Rich Hill") can land on a first name, a person or a disambiguation page:
                # if the article never mentions the place's state up front, try "<name>, <state>" instead
                st = p.get('state')
                if st and ',' not in wtitle and st not in text[:600]:
                    t2, x2, l2 = wikipedia(f"{short}, {st}")
                    if x2 and st in x2[:600]:
                        title, text, links = t2, x2, l2
                if text:
                    blocks.append((f'https://en.wikipedia.org/wiki/{urllib.parse.quote(title.replace(" ", "_"))}', text))
            except Exception as e:
                links = []
                blocks.append((f'wikipedia:{wtitle}', f'[failed: {e}]'))
            for u in links[:3]:
                try:
                    t = page_text(await render(u))
                    if len(t) > 400:  # less is a menu, a redirect to the home page, or a block page
                        blocks.append((u, t))
                except Exception as e:
                    blocks.append((u, f'[failed: {e}]'))
            if p.get('lat') is not None:
                q = urllib.parse.urlencode({'Search': 'Coord', 'Latitude': p['lat'], 'Longitude': p['lng'],
                                            'Miles': miles, 'MilesType': 1})
                try:
                    rows = hmdb_list(await render(f'https://www.hmdb.org/results.asp?{q}'))
                except Exception as e:
                    rows = []
                    blocks.append(('hmdb', f'[failed: {e}]'))
                if rows:
                    # markers in the town itself first, then the rest, skipping repeats of the same title
                    seen, ranked = set(), []
                    # plain addresses ("700 Main Street", "122") and tree plaques say little; story titles first
                    dull = lambda t: bool(re.match(r'\d', t)) or t in ('Bur Oak',)
                    for r in sorted(rows, key=lambda r: (short.lower() not in r[2].lower(), dull(r[0]))):
                        if r[0].lower() not in seen:
                            seen.add(r[0].lower())
                            ranked.append(r)
                    blocks.append(('https://www.hmdb.org (markers nearby)',
                                   '\n'.join(f'- {t} ({town}) {u}' for t, u, town in ranked[:25])))
                    for t, u, _ in ranked[:n_markers]:
                        try:
                            blocks.append((u, f'{t}: ' + hmdb_text(await render(u))))
                        except Exception as e:
                            blocks.append((u, f'[failed: {e}]'))
            out = [f'##### {p.get("id", "")} {p["name"]}']
            for url, text in blocks:
                if max_chars and len(text) > max_chars:
                    text = text[:max_chars] + ' ...'
                out.append(f'=== {url}\n{text.strip()}')
            yield p, '\n\n'.join(out) + '\n'


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    ap = argparse.ArgumentParser()
    ap.add_argument('--name')
    ap.add_argument('--lat', type=float)
    ap.add_argument('--lng', type=float)
    ap.add_argument('--wiki')
    ap.add_argument('--batch', help='JSON list of {id, name, lat, lng, wikipedia, state (full name, optional)}')
    ap.add_argument('--out', help='write one <id>.txt per place into this folder instead of printing')
    ap.add_argument('--miles', type=float, default=1.5, help='HMdb search radius')
    ap.add_argument('--markers', type=int, default=3, help='how many marker texts to fetch in full')
    ap.add_argument('--redo-failed', action='store_true', help='with --out: only places whose packet is missing or has a failed fetch')
    ap.add_argument('--max', type=int, default=6000, help='truncate each source to this many characters')
    a = ap.parse_args()
    if a.batch:
        places = json.loads(Path(a.batch).read_text(encoding='utf8'))
    elif a.name:
        places = [{'id': '', 'name': a.name, 'lat': a.lat, 'lng': a.lng, 'wikipedia': a.wiki}]
    else:
        ap.error('give --name or --batch')
    if a.out:
        Path(a.out).mkdir(parents=True, exist_ok=True)
        if a.redo_failed:
            def done(p):
                f = Path(a.out) / f'{p.get("id") or "place"}.txt'
                return f.exists() and '[failed:' not in f.read_text(encoding='utf8')
            places = [p for p in places if not done(p)]
            print(f'{len(places)} to redo')

    async def run():
        async for p, packet in research(places, a.miles, a.markers, a.max):
            if a.out:
                (Path(a.out) / f'{p.get("id") or "place"}.txt').write_text(packet, encoding='utf8')
                print(f'{p.get("id")} {p["name"]}: {len(packet)} chars')
            else:
                print(packet)
    asyncio.run(run())


if __name__ == '__main__':
    main()
