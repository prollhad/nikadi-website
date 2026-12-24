#!/usr/bin/env python3
"""Puts the Google score and number of reviews on the website, then rebuilds the pages.
   Use:  python3 tools/set-google-rating.py 4.3 31
   Prints CHANGED or SAME. Nothing is changed if the numbers look wrong."""
import re, sys, pathlib, subprocess
root = pathlib.Path(__file__).resolve().parent.parent
f = root / 'site/src.html'
score, count = float(sys.argv[1]), int(sys.argv[2])
assert 1 <= score <= 5 and 1 <= count < 100000, 'numbers look wrong'
s = old = f.read_text(encoding='utf-8')
m = re.search(r'<a class="g-score.*?</a>', s, re.S)
was = int(re.search(r'<span>(\d+) reviews on Google', m.group(0)).group(1))
assert count >= was * 0.7, 'review count fell from %d to %d: check by hand' % (was, count)
n, p = '%.1f' % score, '%d' % round(score * 20)
def fix(block):
    block = re.sub(r'Rated [\d.]+ out of 5 from \d+ Google reviews', 'Rated %s out of 5 from %d Google reviews' % (n, count), block)
    block = re.sub(r'(<b(?: class="tl-n")?>)[1-5]\.\d(</b>)', r'\g<1>%s\2' % n, block)
    block = re.sub(r'(class="stars" style="--p:)[\d.]+%', r'\g<1>%s%%' % p, block)
    block = re.sub(r'\d+ reviews on Google', '%d reviews on Google' % count, block)
    return re.sub(r'(<span class="tl-t">)\d+ Google reviews', r'\g<1>%d Google reviews' % count, block)
s = re.sub(r'<a class="(?:g-score|trustline)\b.*?</a>', lambda k: fix(k.group(0)), s, flags=re.S)
if s == old: print('SAME', n, count); sys.exit(0)
f.write_text(s, encoding='utf-8')
subprocess.run([sys.executable, str(root / 'tools/build-pages.py')], check=True, stdout=subprocess.DEVNULL)
print('CHANGED', n, count)
