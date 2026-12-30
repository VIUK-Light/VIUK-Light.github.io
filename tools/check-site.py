#!/usr/bin/env python3
"""Dependency-free checks for local links, document structure, social metadata and product navigation."""
import struct
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parent.parent
SITE_URL = 'https://viuk-light.org/'
# Kept at their old addresses, but no longer introduced anywhere on the site.
RETIRED_PRODUCTS = {'kizuna'}

OGP_TAGS = (
    'og:type', 'og:site_name', 'og:title', 'og:description', 'og:url',
    'og:image', 'og:image:width', 'og:image:height', 'og:image:alt', 'og:locale',
    'twitter:card', 'twitter:title', 'twitter:description', 'twitter:image', 'twitter:image:alt',
)

def image_size(path):
    data = path.read_bytes()
    if data[:8] == b'\x89PNG\r\n\x1a\n':
        return struct.unpack('>II', data[16:24])
    if data[:4] == b'RIFF' and data[8:12] == b'WEBP':
        chunk = data[12:16]
        if chunk == b'VP8 ':
            width, height = struct.unpack('<HH', data[26:30])
            return width & 0x3fff, height & 0x3fff
        if chunk == b'VP8L':
            bits = struct.unpack('<I', data[21:25])[0]
            return (bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1
        if chunk == b'VP8X':
            return int.from_bytes(data[24:27], 'little') + 1, int.from_bytes(data[27:30], 'little') + 1
    return None

class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.path = path
        self.ids = []
        self.links = []
        self.headings = []
        self.doc_links = []
        self.title_links = []
        self.meta = {}
        self.canonical = None
        self.redirect = False
        self.in_main = False
        self.has_site_nav = False
        self.in_site_nav = False
        self.status_links = []
        self.product = None
        self.feed(path.read_text())

    def handle_starttag(self, tag, values):
        attrs = dict(values)
        if tag == 'main':
            self.in_main = True
        if tag == 'nav' and 'site-nav' in attrs.get('class', '').split():
            self.has_site_nav = True
            self.in_site_nav = True
        if tag == 'a' and self.in_site_nav and attrs.get('href') == 'status.html':
            self.status_links.append(attrs.get('aria-current'))
        if tag == 'body':
            self.product = attrs.get('data-product')
        if tag == 'link' and attrs.get('rel') == 'canonical':
            self.canonical = attrs.get('href')
        if tag == 'meta':
            if (attrs.get('http-equiv') or '').lower() == 'refresh':
                self.redirect = True
            key = attrs.get('property') or attrs.get('name')
            if key:
                self.meta.setdefault(key, []).append(attrs.get('content') or '')
        if 'id' in attrs:
            self.ids.append(attrs['id'])
        for key in ('href', 'src'):
            if attrs.get(key):
                self.links.append(attrs[key])
        if tag in ('h1', 'h2', 'h3', 'h4', 'h5', 'h6') and self.in_main:
            self.headings.append(int(tag[1]))
        if tag == 'a' and 'data-doc-link' in attrs:
            self.doc_links.append(attrs)
        if 'docs-title-link' in attrs.get('class', '').split():
            self.title_links.append(attrs.get('href'))

    def handle_endtag(self, tag):
        if tag == 'main':
            self.in_main = False
        if tag == 'nav':
            self.in_site_nav = False

pages = {p.name: Page(p) for p in ROOT.glob('*.html')}
sitemap = Counter(node.text for node in ElementTree.parse(ROOT / 'sitemap.xml').iterfind('.//{*}loc'))
errors = []
for name, page in pages.items():
    if page.has_site_nav and page.status_links != (['page'] if name == 'status.html' else [None]):
        errors.append(f'{name}: incorrect status link in main navigation')
    for ident, count in Counter(page.ids).items():
        if count > 1:
            errors.append(f'{name}: duplicate id {ident}')
    if page.headings.count(1) != 1:
        errors.append(f'{name}: expected one main h1')
    previous = 0
    for level in page.headings:
        if level > previous + 1:
            errors.append(f'{name}: heading jump h{previous} -> h{level}')
        previous = level
    for link in page.links:
        parsed = urlsplit(link)
        if parsed.scheme or parsed.netloc:
            continue
        target = unquote(parsed.path) or name
        if not (ROOT / target).exists():
            errors.append(f'{name}: missing local target {link}')
        if parsed.fragment and target in pages and unquote(parsed.fragment) not in pages[target].ids:
            errors.append(f'{name}: missing anchor {link}')
    if not page.redirect:
        for key in OGP_TAGS:
            values = page.meta.get(key, [])
            if len(values) != 1 or not values[0].strip():
                errors.append(f'{name}: expected one non-empty {key} meta tag')
        og_type = page.meta.get('og:type', [''])
        if og_type[0] not in ('website', 'article'):
            errors.append(f'{name}: og:type should be website or article')
        if page.meta.get('og:site_name', [''])[0] != 'VIUK-Light':
            errors.append(f'{name}: og:site_name should be VIUK-Light')
        if page.meta.get('og:locale', [''])[0] != 'ja_JP':
            errors.append(f'{name}: og:locale should be ja_JP')
        if page.meta.get('twitter:card', [''])[0] != 'summary_large_image':
            errors.append(f'{name}: twitter:card should be summary_large_image')
        if page.meta.get('og:url', [''])[0] != page.canonical:
            errors.append(f'{name}: og:url does not match canonical')
        if page.meta.get('twitter:title', [''])[0] != page.meta.get('og:title', [''])[0]:
            errors.append(f'{name}: twitter:title does not match og:title')
        image = page.meta.get('og:image', [''])[0]
        if page.meta.get('twitter:image', [''])[0] != image:
            errors.append(f'{name}: twitter:image does not match og:image')
        if page.meta.get('twitter:image:alt', [''])[0] != page.meta.get('og:image:alt', [''])[0]:
            errors.append(f'{name}: twitter:image:alt does not match og:image:alt')
        if not image.startswith(SITE_URL):
            errors.append(f'{name}: og:image must use {SITE_URL}')
        else:
            image_path = ROOT / image.removeprefix(SITE_URL)
            if not image_path.is_file():
                errors.append(f'{name}: missing og:image file {image}')
            else:
                size = image_size(image_path)
                declared = (page.meta.get('og:image:width', [''])[0], page.meta.get('og:image:height', [''])[0])
                if size is None:
                    errors.append(f'{name}: unsupported og:image format {image}')
                elif declared != (str(size[0]), str(size[1])):
                    errors.append(f'{name}: og:image dimensions {declared[0]}x{declared[1]} do not match {size[0]}x{size[1]}')
    if page.product:
        expected = f'{page.product}-docs.html'
        listed = 0 if page.product in RETIRED_PRODUCTS else 1
        if sitemap[SITE_URL + name] != listed:
            errors.append(f'{name}: expected {listed} documentation URLs in sitemap.xml')
        # Section shortcuts are additional to the one link per document.
        documents = Counter(a['href'] for a in page.doc_links if '#' not in a.get('href', '#'))
        product_pages = Counter(key for key, doc in pages.items() if doc.product == page.product)
        if documents != product_pages:
            errors.append(f'{name}: contents must list each document for {page.product} exactly once')
        if page.title_links != [expected]:
            errors.append(f'{name}: incorrect documentation title link')
        current = [a.get('href') for a in page.doc_links if a.get('aria-current') == 'page']
        if current != [name]:
            errors.append(f'{name}: incorrect current documentation link')
        for link in page.doc_links:
            target = pages.get((link.get('href') or '').partition('#')[0])
            if target is None or target.product != page.product:
                errors.append(f'{name}: cross-product documentation link {link.get("href")}')

if errors:
    print('\n'.join(errors))
    raise SystemExit(1)
print(f'PASS: {len(pages)} pages; {sum(bool(p.product) for p in pages.values())} documentation pages; links, anchors, IDs, headings, social metadata and product navigation.')
