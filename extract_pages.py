# -*- coding: utf-8 -*-
import os, re, json
rows = []
for n in range(1, 209):
    p = f'ocr_all/p{n:03d}.txt'
    if not os.path.exists(p):
        continue
    lines = [l.strip() for l in open(p, encoding='utf-8').read().splitlines()]
    for l in lines:
        if not l:
            continue
        # headings usually short, include باب/كتاب and no hadith narration markers
        if len(l) <= 100 and re.search(r'(باب|كتاب)\s', l) and not re.search(r'قال|حدث|عن ', l):
            rows.append((n, l))
with open('section_pages.txt', 'w', encoding='utf-8') as f:
    for n, l in rows:
        f.write(f'{n}\t{l}\n')
print(len(rows))
