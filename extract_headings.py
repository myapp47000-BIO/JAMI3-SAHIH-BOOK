# -*- coding: utf-8 -*-
import re
s = open('source_ocr.txt', encoding='utf-8').read()
lines = s.splitlines()
out = []
for i, l in enumerate(lines):
    t = l.strip()
    if re.search(r'(باب|كتاب|الجزء|جزء)\s', t) and len(t) < 95:
        out.append(f'{i+1}\t{t}')
open('headings.txt', 'w', encoding='utf-8').write('\n'.join(out))
print(len(out), 'headings')
