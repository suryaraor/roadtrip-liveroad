"""Fetch clean, readable text for researching guide notes.

    python tools/fetch-text.py "Warrenton, Missouri"            # full Wikipedia article (API, plain text)
    python tools/fetch-text.py https://example.org/history      # any page, main text only (trafilatura)
    python tools/fetch-text.py --browser https://example.org    # JavaScript-heavy page (Crawl4AI, headless Chromium)
    python tools/fetch-text.py ... --max 6000 --out notes.txt

Arguments that start with http are fetched as pages; anything else is treated as a Wikipedia title.
Needs: pip install trafilatura crawl4ai && crawl4ai-setup  (the venv at ~/.venvs/scrape has both).
"""
import argparse
import asyncio
import json
import sys
import urllib.parse
import urllib.request

UA = 'roadtrip-notes/1.0'


def wikipedia(title):
    q = urllib.parse.urlencode({'action': 'query', 'prop': 'extracts', 'explaintext': 1, 'redirects': 1,
                                'titles': title, 'format': 'json'})
    req = urllib.request.Request('https://en.wikipedia.org/w/api.php?' + q, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        pages = json.loads(r.read().decode('utf8'))['query']['pages']
    page = next(iter(pages.values()))
    return page.get('title', title), page.get('extract') or ''


def page(url):
    import trafilatura
    html = trafilatura.fetch_url(url)
    if not html:
        return ''
    return trafilatura.extract(html, include_comments=False, include_tables=True, favor_precision=True) or ''


def browser(url):
    from crawl4ai import AsyncWebCrawler

    async def run():
        async with AsyncWebCrawler() as c:
            r = await c.arun(url=url)
            md = r.markdown
            return getattr(md, 'fit_markdown', None) or getattr(md, 'raw_markdown', None) or str(md or '')
    return asyncio.run(run())


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    ap = argparse.ArgumentParser()
    ap.add_argument('items', nargs='+', help='Wikipedia titles or URLs')
    ap.add_argument('--browser', action='store_true', help='render URLs in headless Chromium (Crawl4AI)')
    ap.add_argument('--max', type=int, default=0, help='truncate each text to this many characters')
    ap.add_argument('--out', help='also write everything to this file')
    a = ap.parse_args()
    parts = []
    for it in a.items:
        try:
            if it.startswith('http'):
                name, text = it, (browser(it) if a.browser else page(it))
            else:
                name, text = wikipedia(it)
        except Exception as e:  # keep going; one bad source shouldn't stop the batch
            name, text = it, f'[fetch failed: {e}]'
        if a.max and len(text) > a.max:
            text = text[:a.max] + ' ...'
        parts.append(f'===== {name} ({len(text)} chars)\n{text.strip()}\n')
    out = '\n'.join(parts)
    print(out)
    if a.out:
        open(a.out, 'w', encoding='utf8').write(out)


if __name__ == '__main__':
    main()
