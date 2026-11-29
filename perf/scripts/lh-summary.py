"""Медианы Lighthouse по папке отчётов: python3 perf/scripts/lh-summary.py perf/reports/<метка>"""
import json,sys,glob,os,gzip,statistics as st
from collections import defaultdict
rows=defaultdict(list)
for f in sorted(glob.glob(os.path.join(sys.argv[1],'*.json'))+glob.glob(os.path.join(sys.argv[1],'*.json.gz'))):
    name=os.path.basename(f).split('.')[0]
    d=json.load(gzip.open(f) if f.endswith('.gz') else open(f)); a=d['audits']
    if d['categories']['performance']['score'] is None: continue
    bw=defaultdict(int)
    for it in a['network-requests']['details']['items']:
        bw[it.get('resourceType','')]+=it.get('transferSize',0)
    rows[name].append(dict(perf=d['categories']['performance']['score']*100,
      fcp=a['first-contentful-paint']['numericValue'],lcp=a['largest-contentful-paint']['numericValue'],
      tbt=a['total-blocking-time']['numericValue'],cls=a['cumulative-layout-shift']['numericValue'],
      si=a['speed-index']['numericValue'],dom=a['dom-size']['numericValue'] if 'dom-size' in a else 0,
      mt=a['mainthread-work-breakdown']['numericValue'],
      html=bw['Document']/1024,js=bw['Script']/1024,css=bw['Stylesheet']/1024,font=bw['Font']/1024,img=bw['Image']/1024))
print('| URL | Perf | FCP s | LCP s | TBT ms | CLS | SI s | Main thread ms | DOM | HTML KB | JS KB | CSS KB | Fonts KB | Img KB |')
print('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|')
for n,rs in rows.items():
    m=lambda k: st.median([r[k] for r in rs])
    print(f"| {n.replace('_','/')} | {m('perf'):.0f} | {m('fcp')/1000:.2f} | {m('lcp')/1000:.2f} | {m('tbt'):.0f} | {m('cls'):.3f} | {m('si')/1000:.2f} | {m('mt'):.0f} | {m('dom'):.0f} | {m('html'):.0f} | {m('js'):.0f} | {m('css'):.0f} | {m('font'):.0f} | {m('img'):.0f} |  (n={len(rs)})")
