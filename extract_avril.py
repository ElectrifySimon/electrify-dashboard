import sys, zipfile, re, json, pathlib
from xml.etree import ElementTree as ET

N = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
src = sys.argv[1]
out = pathlib.Path(sys.argv[2])

z = zipfile.ZipFile(src)
wb = ET.fromstring(z.read('xl/workbook.xml'))
rels = ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))
rmap = {r.get('Id'): r.get('Target') for r in rels}
ss = []
if 'xl/sharedStrings.xml' in z.namelist():
    sst = ET.fromstring(z.read('xl/sharedStrings.xml'))
    ss = [''.join(t.text or '' for t in si.iter(N + 't')) for si in sst]

def sheet(name):
    for s in wb.iter(N + 'sheet'):
        if s.get('name') == name:
            p = 'xl/' + rmap[s.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id')].lstrip('/').replace('xl/', '')
            x = ET.fromstring(z.read(p))
            rows = []
            for r in x.iter(N + 'row'):
                row = {}
                for c in r.findall(N + 'c'):
                    col = re.match(r'[A-Z]+', c.get('r')).group(0)
                    v = c.find(N + 'v'); isx = c.find(N + 'is')
                    if v is None and isx is None:
                        continue
                    if c.get('t') == 's':
                        row[col] = ss[int(v.text)]
                    elif isx is not None:
                        row[col] = ''.join(t.text or '' for t in isx.iter(N + 't'))
                    else:
                        row[col] = v.text
                rows.append((int(r.get('r')), row))
            return rows
    raise SystemExit('missing sheet ' + name)

def num(v):
    try:
        return round(float(v), 3)
    except (TypeError, ValueError):
        return None

# ---- Figure 7
rows = sheet('Figure 7')
f7 = {'hour': [], 'load': [], 'wind': [], 'solar': [],
      'sliceHour': [], 'sliceLoad': [], 'sliceWind': [], 'sliceSolar': []}
for rn, r in rows:
    if rn < 3:
        continue
    if 'A' in r and num(r.get('B')) is not None:
        f7['hour'].append(num(r.get('A')))
        f7['load'].append(num(r.get('B')))
        f7['wind'].append(num(r.get('C')))
        f7['solar'].append(num(r.get('D')))
    if 'G' in r and num(r.get('J')) is not None:
        f7['sliceHour'].append(num(r.get('G')))
        f7['sliceWind'].append(num(r.get('H')))
        f7['sliceSolar'].append(num(r.get('I')))
        f7['sliceLoad'].append(num(r.get('J')))

# ---- Figure 8
rows = sheet('Figure 8')
f8 = {'hour': [], 'steel': [], 'agri': [], 'other': []}
for rn, r in rows:
    if rn < 2 or num(r.get('A')) is None:
        continue
    f8['hour'].append(num(r.get('A')))
    f8['steel'].append(num(r.get('B')))
    f8['agri'].append(num(r.get('C')))
    f8['other'].append(num(r.get('D')))

# ---- Figure 10 (LA100, 2045): fall day and peak day, three scenarios
rows = sheet('LA100 data')
blocks = {'moderate': 'A', 'high': 'H', 'stress': 'O'}
f10 = {}
for key, col in blocks.items():
    sets = {}
    for i, (rn, r) in enumerate(rows):
        label = str(r.get(col) or '')
        if not (label.lower().startswith('fall day') or label.lower().startswith('peak day')):
            continue
        kind = 'fall' if label.lower().startswith('fall') else 'peak'
        if kind in sets:
            continue
        hdr = rows[i + 1][1]
        letters = [chr(ord(col) + k) for k in range(6)]
        cols = {hdr[c]: c for c in letters if hdr.get(c)}
        hours, series = [], {k: [] for k in cols if k != 'Hour'}
        for rn2, r2 in rows[i + 2:i + 26]:
            hours.append(str(r2.get(col)))
            for name, c in cols.items():
                if name != 'Hour':
                    series[name].append(num(r2.get(c)))
        sets[kind] = {'hours': hours, 'series': series}
    f10[key] = sets

# ---- Figure 11 (Elia)
rows = sheet('Elia data')
f11 = {'day': [], 'hour': [], 'historical': [], 'climate': [], 'variants': [[], [], []]}
for rn, r in rows:
    if rn < 5 or not r.get('A'):
        continue
    f11['day'].append(str(r.get('A')))
    f11['hour'].append(str(r.get('B')))
    f11['historical'].append(num(r.get('C')))
    f11['climate'].append(num(r.get('D')))
    for i, c in enumerate('EFG'):
        f11['variants'][i].append(num(r.get(c)))

data = {'fig7': f7, 'fig8': f8, 'fig10': f10, 'fig11': f11}
out.write_text('window.AVRIL_FIGS = ' + json.dumps(data, separators=(',', ':')) + ';\n')
print('fig7', len(f7['hour']), 'sliced', len(f7['sliceHour']),
      '| fig8', len(f8['hour']),
      '| fig10', {k: {kk: len(vv['hours']) for kk, vv in v.items()} for k, v in f10.items()},
      '| fig11', len(f11['hour']))
