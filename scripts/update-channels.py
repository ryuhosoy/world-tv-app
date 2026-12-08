#!/usr/bin/env python3
"""Re-scrape every TV channel and rewrite src/data/channels.json.

Usage:  python3 scripts/update-channels.py
"""
import collections
import json
import os
import re
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor

OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'data', 'channels.json')
UA = {'User-Agent': 'Mozilla/5.0 (world-tv-app data updater)'}


def get(url):
    for _ in range(3):
        try:
            req = urllib.request.Request(url, headers=UA)
            return urllib.request.urlopen(req, timeout=20).read().decode('utf-8', 'replace')
        except Exception:
            time.sleep(2)
    return None


def channel_paths():
    xml = get('https://globenow.tv/sitemap-tv.xml') or ''
    paths = re.findall(r'<loc>https://globenow\.tv/tv/([^<]+)</loc>', xml)
    return sorted({p for p in paths if re.fullmatch(r'[^/]+/[^/]+', p) and not p.endswith('/abroad')})


def scrape(path):
    h = get('https://globenow.tv/ja/tv/' + path)
    time.sleep(0.2)
    if not h:
        return None
    country, slug = path.split('/')
    d = {'country': country, 'slug': slug, 'genre': 'General', 'lang': ''}
    for raw in re.findall(r'<script type="application/ld\+json">(.*?)</script>', h, re.S):
        try:
            ld = json.loads(raw)
        except ValueError:
            continue
        t = ld.get('@type')
        if t == 'BreadcrumbList' and len(ld['itemListElement']) >= 4:
            d['countryJa'] = ld['itemListElement'][2]['name']
            d['name'] = ld['itemListElement'][3]['name']
        elif t == 'TelevisionChannel':
            d['name'] = ld.get('name') or d.get('name')
            d['genre'] = ld.get('genre') or 'General'
            d['countryEn'] = ld.get('providesBroadcastService', {}).get('areaServed', {}).get('name')
        elif t == 'VideoObject':
            m = re.search(r'（([^）]+)）', ld.get('description') or '')
            d['lang'] = m.group(1) if m else ''
    m = re.search(r'data-yt="([^"]+)"', h)
    if not m or 'name' not in d:
        return None
    d['yt'] = m.group(1)
    return d


def main():
    paths = channel_paths()
    print(f'{len(paths)} channel pages')
    with ThreadPoolExecutor(4) as ex:
        rows = [r for r in ex.map(scrape, paths) if r]
    countries = collections.OrderedDict()
    channels = []
    for r in rows:
        c = countries.setdefault(r['country'], {
            'slug': r['country'], 'nameJa': r.get('countryJa', r['country']),
            'nameEn': r.get('countryEn') or r['country'], 'count': 0})
        c['count'] += 1
        channels.append({k: r[k] for k in ('country', 'slug', 'name', 'genre', 'lang', 'yt')})
    data = {
        'scrapedAt': time.strftime('%Y-%m-%d'),
        'countries': sorted(countries.values(), key=lambda x: -x['count']),
        'channels': channels,
    }
    with open(OUT, 'w') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    print(f'wrote {len(countries)} countries / {len(channels)} channels -> {os.path.normpath(OUT)}')


if __name__ == '__main__':
    main()
