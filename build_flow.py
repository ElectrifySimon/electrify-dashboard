"""Regroup the dashboard panels into the report's seven-section flow.

Order, titles and grouping follow electrify-planning's argument:
1 timing enters the capacity decision, 2 four driver groups by sector,
3 a family of curves, 4 residual demand, 5 time-slice compression,
6 methodological priorities, 7 capacity credit.
"""
import re
import pathlib

P = pathlib.Path('index.html')
s = P.read_text()

cards = {}
for m in re.finditer(r'<article class="[^"]*">[\s\S]*?</article>', s):
    c = m.group(0)
    pid = re.search(r'id="(chart-[^"]+)"', c)
    if pid:
        cards[pid.group(1)] = c


ICONS = [
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 1.8"/></svg>',
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 12h4M12 12h8M4 17h12M20 17h0"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="17" r="2"/></svg>',
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17c3.5 0 3.5-9 7-9s3.5 9 7 9 3.5-5 4-5"/><path d="M3 20h18"/></svg>',
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16a6 6 0 0 1 6-6h8"/><path d="M13 5.5 18.5 10 13 14.5"/><path d="M4 20h16"/></svg>',
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="4" rx="1.2"/><rect x="3" y="11.5" width="12" height="4" rx="1.2"/><rect x="3" y="18" width="7" height="3" rx="1.2"/></svg>',
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5l3 3 4-5 4 5 4-4"/><path d="M4 17h16M4 20h10"/></svg>',
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="8" width="15" height="9" rx="2"/><path d="M18 11h2.5v3H18"/><path d="M6.5 12.5h1.5m2.5 0h1.5"/></svg>',
]

FLOW = [
    ("01", "When demand arrives",
     "Electrification changes when a country draws power, and that timing now enters the capacity decision.",
     ["chart-heat", "chart-weekend"]),
    ("02", "Demand drivers",
     "Four groups of drivers set demand profiles, and each sector weights them differently.",
     ["chart-fig16", "chart-fig13", "chart-fig14", "chart-fig15", "chart-fig19",
      "chart-evpeak", "chart-evtotal", "chart-fig8", "chart-fig12", "chart-indnorm",
      "chart-fig22", "chart-fig23", "chart-fig24", "chart-actemp", "chart-acyear"]),
    ("03", "Family of curves",
     "A country's demand is a family of curves, and planning must cover the most demanding one.",
     ["chart-fig1", "chart-fig2", "chart-fig18", "chart-fig7"]),
    ("04", "Residual demand",
     "Wind and solar reduce residual demand to 1.7 GW at their best hour, while 99% of the year requires more than 10 GW.",
     ["chart-fig3ldc", "chart-fig4", "chart-ramp"]),
    ("05", "Time slices",
     "Most long-term models compress a year of hours into 10 to 64 time slices, and the compression moves the peak.",
     ["chart-fig7slice", "chart-fig17"]),
    ("06", "Priorities",
     "Five methodological priorities for long-term energy models.",
     ["chart-fig10", "chart-fig11"]),
    ("07", "Capacity credit",
     "Timing determines the capacity credit, and the capacity credit determines the mix and the cost.",
     ["chart-fig5"]),
]

used = [pid for _, _, _, ids in FLOW for pid in ids]
missing = [pid for pid in used if pid not in cards]
orphan = [pid for pid in cards if pid not in used]
print('missing from page:', missing)
print('not placed:', orphan)

# KPI strip: take the tile row only, by balanced <div> depth
src = s
i = src.find('<div class="dkpi"')
assert i > 0, 'kpi strip not found'
depth = 0
j = i
while j < len(src):
    if src.startswith('<div', j):
        depth += 1
        j = src.find('>', j) + 1
        continue
    if src.startswith('</div', j):
        depth -= 1
        j = src.find('>', j) + 1
        if depth == 0:
            break
        continue
    j += 1
tiles = src[i:j]
kpi = '<section class="kpis" id="kpis" aria-label="Headline numbers">' + tiles + '</section>'

rail, views = [], []
for i, (num, label, claim, ids) in enumerate(FLOW):
    on = ' on' if i == 0 else ''
    sel = 'true' if i == 0 else 'false'
    rail.append(f'      <button class="tab{on}" role="tab" aria-selected="{sel}" data-view="v{int(num)}" title="{claim}">'
                f'{ICONS[i]}{label}</button>')
    body = '\n'.join('        ' + cards[pid] for pid in ids if pid in cards)
    views.append(f'''    <section class="view{on}" id="v{int(num)}" role="tabpanel" aria-label="{label}">
      <h2 class="flow-claim">{claim}</h2>
      <div class="vgrid">
{body}
      </div>
    </section>''')

doc = f'''<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Planning for electrification: demand profiles</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/dash.css?v=9">
<link rel="stylesheet" href="assets/style.css?v=41">
</head>
<body>
<div class="dash">
  <aside class="drail" aria-label="Report sections">
    <div class="dbrand">
      <span class="dmark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M13 2 5.5 13.5H11L9.5 22 18 10h-5.5z"/></svg></span>
      <div class="dname"><span class="dk">Demand profiles</span><span class="dt">Planning for electrification with renewables</span></div>
    </div>
    <nav class="dnav tabs" role="tablist" aria-label="Report sections">
{chr(10).join(rail)}
    </nav>
    <div class="dfoot">
      <a class="dlink" href="https://electrifysimon.github.io/electrify-planning/"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>Back to the report</a>
      <span class="dmeta">IRENA 2026</span>
    </div>
  </aside>
  <div class="dstage">
    <header class="dbar">
      {kpi}
    </header>
    <main class="views">
{chr(10).join(views)}
    </main>
  </div>
</div>
<script src="assets/echarts.min.js"></script>
<script src="assets/data.js?v=37"></script>
<script src="assets/avril_extra.js?v=37"></script>
<script src="assets/app.js?v=53"></script>
<script src="assets/derived.js?v=37"></script>
<script src="assets/avril-figures.js?v=2"></script>
<script src="assets/charts2.js?v=50"></script>
<script src="assets/palette.js?v=37"></script>
<script src="assets/mount.js?v=3"></script>
<script src="assets/dash.js?v=5"></script>
</body>
</html>
'''
P.write_text(doc)
print('views', len(views), 'panels placed', len(used) - len(missing), 'bytes', len(doc))
