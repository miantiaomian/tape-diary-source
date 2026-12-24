"""Rebuild the city table without adding a runtime dependency.

Download Natural Earth's *full* public-domain 1:10m Populated Places v5.1.2:
https://naturalearth.s3.amazonaws.com/5.1.2/10m_cultural/ne_10m_populated_places.zip
https://www.naturalearthdata.com/about/terms-of-use/

Run: python tools/build-cities.py /path/to/ne_10m_populated_places.zip
Requires only Python 3.9+ with its standard library.
"""

import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import struct
import unicodedata
from zipfile import ZipFile

SHA256 = 'cd149186f03d2603e0410da399b980a4357d0ac32d3a2305a49ed3dffcc41d7b'
TARGET = Path(__file__).resolve().parents[1] / 'src' / 'cities.js'

# Local spellings from Natural Earth's multilingual name fields.
LOCAL = {}
for language, regions in {
    'AR': 'AE BH DZ EG IQ JO KW LB LY MA OM PS QA SA SD SY TN YE',
    'BN': 'BD', 'DE': 'AT CH DE LI', 'EL': 'GR CY',
    'ES': 'AR BO CL CO CR CU DO EC ES GT HN MX NI PA PE PR PY SV UY VE',
    'FA': 'IR', 'FR': 'BE CA CH FR LU MC', 'HE': 'IL', 'HI': 'IN',
    'HU': 'HU', 'ID': 'ID', 'IT': 'IT SM CH VA', 'JA': 'JP', 'KO': 'KR KP',
    'NL': 'BE NL', 'PL': 'PL', 'PT': 'BR PT', 'RU': 'BY KZ RU',
    'SV': 'SE FI', 'TR': 'TR', 'UK': 'UA', 'UR': 'PK', 'VI': 'VN',
}.items():
    for region in regions.split():
        LOCAL.setdefault(region, []).append('NAME_' + language)

ALIASES = {
    ('US', 'New York City'): ['NYC', '纽约市'], ('US', 'Los Angeles'): ['LA'],
    ('US', 'San Francisco'): ['SF', '三藩市'], ('US', 'Washington'): ['Washington DC'],
    ('CZ', 'Prague'): ['Praha'], ('TH', 'Bangkok'): ['กรุงเทพมหานคร', 'กรุงเทพ'],
    ('KR', 'Seoul'): ['서울', '汉城'], ('HK', 'Hong Kong'): ['HK'],
    ('JP', 'Kōbe'): ['神户'], ('JP', 'Kagoshima'): ['鹿儿岛'],
    ('PT', 'Lisbon'): ['Lisboa'], ('DE', 'Düsseldorf'): ['杜塞尔多夫'],
    ('US', 'Portland'): ['波特兰'], ('US', 'Sacramento'): ['萨克拉门托'],
    ('GB', 'London'): ['伦敦市'], ('MX', 'Mexico City'): ['CDMX'],
}


def dbf_rows(archive):
    """Read fields from the DBF directory. All values here are stored as UTF-8."""
    with ZipFile(archive) as z:
        data = z.read('ne_10m_populated_places.dbf')
    count, start, stride = struct.unpack_from('<IHH', data, 4)
    fields = {}
    offset = 1  # byte zero is the deletion marker
    for pos in range(32, start - 1, 32):
        field = data[pos:pos + 11].partition(b'\0')[0].decode('ascii')
        length = data[pos + 16]
        fields[field] = slice(offset, offset + length)
        offset += length
    for i in range(count):
        row = data[start + i * stride:start + (i + 1) * stride]
        if row[0] != 42:
            yield {k: row[s].decode('utf-8').strip() for k, s in fields.items()}


def key(name):
    return ''.join(c for c in unicodedata.normalize('NFKD', name.lower())
                   if c.isalnum())


def records(archive):
    # This order breaks ties when two cities have the same name.
    rows = sorted(dbf_rows(archive), key=lambda r: -int(r['POP_MAX']))
    counts = Counter((r['ISO_A2'], r['NAME_EN']) for r in rows)
    for r in rows:
        en, zh, iso = r['NAME_EN'], r['NAME_ZH'], r['ISO_A2']
        region = r['ADM0NAME'] if iso == '-99' else iso
        fields = ['NAME', 'NAMEASCII', 'NAME_ZHT', *LOCAL.get(iso, ())]
        # Include more international spellings for common travel destinations.
        if int(r['POP_MAX']) >= 250000 or r['ADM0CAP'] == '1':
            fields.extend(['NAME_JA', 'NAME_KO', 'NAME_DE', 'NAME_ES', 'NAME_FR',
                           'NAME_PT', 'NAME_RU', 'NAME_AR', 'NAME_IT'])
        names = [r[k] for k in fields] + ALIASES.get((iso, en), [])
        seen, extra = {key(en), key(zh), ''}, []
        for name in names:
            if key(name) not in seen and '?' not in name:
                seen.add(key(name))
                extra.append(name)
        item = [en, zh, region, round(float(r['LATITUDE']), 4),
                round(float(r['LONGITUDE']), 4)]
        area = r['ADM1NAME'] if counts[iso, en] > 1 else ''
        if extra or area:
            item.append('|'.join(extra))
        if area:
            item.append(area)
        yield json.dumps(item, ensure_ascii=False, separators=(',', ':'))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive', type=Path)
    archive = parser.parse_args().archive
    if hashlib.sha256(archive.read_bytes()).hexdigest() != SHA256:
        parser.error('Expected the full Natural Earth populated places ZIP v5.1.2.')
    before, start, rest = TARGET.read_text(encoding='utf-8').partition('// BEGIN CITY TABLE\n')
    _, end, after = rest.partition('// END CITY TABLE')
    if not start or not end:
        parser.error('Table markers missing in cities.js')
    table = ',\n'.join(records(archive)) + '\n'
    with TARGET.open('w', newline='\n', encoding='utf-8') as output:
        output.write(before + start + table + end + after)
    print('Wrote', table.count('\n'), 'places to', TARGET)


if __name__ == '__main__':
    main()
