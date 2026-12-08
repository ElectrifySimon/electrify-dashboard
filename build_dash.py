"""Rebuild the electric dashboard as a screen-based app: fixed chrome, tabbed views, no prose."""
import pathlib, re

SRC = pathlib.Path('index.html')
html = SRC.read_text()

# --- KPI tiles -------------------------------------------------------------
kpi = re.search(r'<section class="kpi-band"[^>]*>(.*?)</section>', html, re.S).group(1)

# --- panels per section ----------------------------------------------------
secs = re.split(r'<section class="rep-sec" id="sec-(\d)">', html)
# secs = [head, '1', body, '2', body, ...]
views = []
for i in range(1, len(secs), 2):
    num, body = secs[i], secs[i + 1]
    h2 = re.search(r'<h2>(.*?)</h2>', body, re.S)
    title = re.sub(r'<[^>]+>', '', h2.group(1)).strip() if h2 else ''
    panels = re.findall(r'<article class="panel[^"]*">[\s\S]*?</article>', body)
    # strip prose blocks that are not a chart
    clean = []
    for p in panels:
        p = re.sub(r'<p class="note">[\s\S]*?</p>', '', p)
        clean.append(p)
    if clean:
        views.append((num, title, clean))

assert len(views) == 6, [v[0] for v in views]

NAMES = {
    '1': 'Profile concepts',
    '2': 'Visualisations',
    '3': 'Demand drivers',
    '4': 'Sectors',
    '5': 'Planning models',
    '6': 'Challenges',
}

rail = '\n'.join(
    f'      <button class="tab{" on" if n == "1" else ""}" data-view="v{n}">'
    f'<span class="rn">{n.zfill(2)}</span>{NAMES[n]}</button>'
    for n, _, _ in views
)

vblocks = []
for n, title, panels in views:
    grid = '\n'.join('        ' + p.replace('\n', '\n        ') for p in panels)
    vblocks.append(f'''    <section class="view{" on" if n == "1" else ""}" id="v{n}">
      <h1 class="view-title">{title}</h1>
      <div class="vgrid">
{grid}
      </div>
    </section>''')

doc = f'''<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Electrification dashboard</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/style.css?v=41">
<link rel="stylesheet" href="assets/dash.css?v=1">
</head>
<body>
<div class="dash">
  <aside class="drail" aria-label="Sections">
    <div class="dbrand"><span class="dk">Dashboard</span><span class="dt">Planning for electrification</span></div>
{rail}
  </aside>
  <div class="dstage">
    <header class="dbar">
      <div class="dbar-l"><span class="dbar-k">Electricity demand profiles</span><span class="dbar-s">Seven views, one dataset. Germany, California, Denmark, Belgium and the EU-27.</span></div>
      <div class="dkpi">
{kpi}
      </div>
    </header>
    <main class="views">
{chr(10).join(vblocks)}
    </main>
  </div>
</div>
<script src="assets/echarts.min.js"></script>
<script src="assets/data.js?v=37"></script>
<script src="assets/avril_extra.js?v=37"></script>
<script src="assets/app.js?v=49"></script>
<script src="assets/derived.js?v=37"></script>
<script src="assets/avril-figures.js?v=2"></script>
<script src="assets/charts2.js?v=44"></script>
<script src="assets/palette.js?v=37"></script>
<script src="assets/mount.js?v=2"></script>
<script src="assets/dash.js?v=1"></script>
</body>
</html>
'''
SRC.write_text(doc)
print('views', [(n, len(p)) for n, _, p in views])
print('bytes', len(doc))
