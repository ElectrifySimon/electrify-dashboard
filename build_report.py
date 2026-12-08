import re, pathlib, sys

P = pathlib.Path('/home/simon/.hermes/cache/scratch/ed')
html = (P / 'index.html').read_text()

# ---------- collect panels
PANELS = {}
for m in re.finditer(r'<article class="panel[^"]*">.*?</article>', html, re.S):
    block = m.group(0)
    ids = re.findall(r'id="(chart-[a-z0-9]+)"', block)
    for i in ids:
        PANELS[i] = block

def panel(*ids, cls=''):
    out = []
    for i in ids:
        if i in PANELS:
            b = PANELS[i]
            out.append(b)
    return "\n".join(out)

def row(inner, cls='row'):
    return f'      <div class="{cls}">\n{inner}\n      </div>'

def detail(bullets, label='See more'):
    lis = "\n".join(f'          <li>{b}</li>' for b in bullets)
    return f'''      <details class="see-more">
        <summary>{label}</summary>
        <ul>
{lis}
        </ul>
      </details>'''

SECTIONS = [
 ('01', 'Demand profile concepts',
  'Electricity demand varies across daily, weekly, seasonal and annual time scales.',
  'A demand profile is the hourly shape behind an annual total. Supply has to match it in every hour, so the shape decides how much capacity a system needs, not the annual number.',
  row(panel('chart-fig1')),
  ['Electricity demand profiles, also referred to as load profiles or load curves, represent the variation in electricity consumption over time.',
   'Supply needs to match demand at all times, so profiles matter for real-time operation and for long-term planning.',
   'Higher peaks and troughs in the profile require more investment in flexibility options, which need to be planned well in advance.']),

 ('02', 'Different variants of visualisation',
  'The same year of demand can be read as a curve, a duration curve, a heat map or a residual load. Each answers a different planning question.',
  'A line chart shows when the peak arrives, a duration curve shows how long it lasts, and a residual curve shows what wind and solar leave for the rest of the fleet to serve.',
  row(panel('chart-fig2', 'chart-fig7')) + '\n' + row(panel('chart-heat', cls='panel full')) + '\n' + row(panel('chart-weekend')) + '\n' + row(panel('chart-fig4', 'chart-fig17')),
  ['Figure 1 and Figure 2 in the report show the German year and a representative summer week.',
   'Figure 3 gives the load duration curve and the residual load duration curve for Germany in 2024.',
   'Figure 4 is the California duck curve, first identified by CAISO in 2013.']),

 ('03', 'Demand profile drivers',
  'The clean energy transition is driving changes to the temporal profiles of electricity demand.',
  'Technological choice, social and behavioural factors, flexibility and climate set the shape, and each end-use sector weights them differently.',
  row(panel('chart-fig5')),
  ['Buildings: electrified heating and cooling bring higher weather-sensitive daily and seasonal peaks unless residential flexibility scales.',
   'Transport: electric vehicles add a flexible but potentially peak-amplifying load, sensitive to charging behaviour and smart charging.',
   'Industry: profiles may stay relatively flat, with greater ability to turn up and down and absorb low-cost VRE.',
   'Cross-sector: planners need the aggregate flexibility potential across the system over different time scales.']),

 ('04', 'Sectoral demand profile drivers and illustration',
  'Buildings, transport and industry each carry a different curve, and the difference survives aggregation.',
  'A building responds to weather and tariffs, a vehicle to when it is plugged in, and a plant to its production schedule. The report illustrates each with annex figures.',
  row(panel('chart-fig8')) + '\n      <h3 class="secsub">Buildings</h3>\n' + row(panel('chart-fig14', 'chart-fig16')) + '\n' + row(panel('chart-fig13', 'chart-fig18')) + '\n' + row(panel('chart-fig15', 'chart-actemp')) + '\n' + row(panel('chart-acyear')) +
  '\n      <h3 class="secsub">Transport</h3>\n' + row(panel('chart-fig19', 'chart-evpeak')) + '\n' + row(panel('chart-evtotal')) +
  '\n      <h3 class="secsub">Industry</h3>\n' + row(panel('chart-fig23', 'chart-indnorm')) + '\n' + row(panel('chart-fig12', 'chart-fig22')) + '\n' + row(panel('chart-fig24')),
  ['Buildings: Figure 14 heat pumps in Lower Saxony, Figure 16 residential and commercial profiles in Malaysia, Figure 13 air conditioning in India, Figure 18 data centres by use case.',
   'Transport: Figure 19 EV charging by vehicle use case, and the aggregate evening peak.',
   'Industry: Figure 23 EU industrial load curve, and the normalised process profiles.',
   'Figure 17 shows Danish household consumption by hour, where dynamic tariffs and smart meters cut the 18:00 share by one percentage point between 2021 and 2023.']),

 ('05', 'The need for accurate representation in energy planning models',
  'In long-term planning, the alignment between VRE supply and demand profiles ensures the accurate representation of the value of low-cost VRE.',
  'Profiles enter the model as a limited set of hours. The compression decides the capacity credit given to wind and solar, and with it the generation mix and the system cost.',
  row(panel('chart-fig3ldc', 'chart-ramp')),
  ['Demand data are developed hourly and then approximated to keep modelling tractable, usually as representative days or weeks.',
   'Long-term models commonly use 10 to 64 time slices to represent all hours of the year.',
   'IRENA built an algorithm for the Continental Master Plan for Africa that keeps the annual peak in its own slice, with the extra demand removed proportionately from the rest.']),

 ('06', 'Challenges and innovative ways of addressing them',
  'Modellers often scale a historical profile by projected demand, and that shortcut hides the load that sets the peak.',
  'Overestimating the peak buys capacity that sits idle. Underestimating it produces loss of load and price spikes. Both are avoidable if the profile is built from end uses and tested across a range.',
  '',
  ['Over-investment leaves underutilised generators, curtailment and stranded assets, and consumers pay for them.',
   'Under-investment produces generation shortages, loss of load and a surge in prices across hours.',
   'Testing a range of profiles supports robust investment plans, tariffs, procurement strategies and interconnection timelines.']),

 ('07', 'Recommendations',
  'Recommendations for long-term planners.',
  'Models should not depend on historical trends. Future profiles should account for emerging end uses and for the influence of demand-side flexibility.',
  '''      <ol class="steps">
        <li><span class="step-num">01</span><div><h3>Replace static projections with bottom-up approaches</h3><p>Aggregate future profiles by sector at minimum, and by end use where data allow.</p></div></li>
        <li><span class="step-num">02</span><div><h3>Represent flexible demand as a resource</h3><p>Split each profile into flexible and inflexible parts, then let the optimisation dispatch the flexible share.</p></div></li>
        <li><span class="step-num">03</span><div><h3>Use international literature and open databases</h3><p>Where national data are thin, take proxies from the literature and validate the assumptions with stakeholders.</p></div></li>
        <li><span class="step-num">04</span><div><h3>Use literature estimates of flexibility</h3><p>Build alternate flexible profiles for scenario analysis from published flexibility estimates.</p></div></li>
        <li><span class="step-num">05</span><div><h3>Model a range of demand profiles</h3><p>Run sensitivities across weather years and electrification futures to test resource adequacy, flexibility needs and cost.</p></div></li>
      </ol>''',
  ['A sixth, advanced recommendation covers statistical approaches and data-driven algorithms, outlined in Box 9 of the report.']),
]

body_out = []
for num, kicker, head, lede, inner, bullets in SECTIONS:
    body_out.append(f'''    <section class="rep-sec" id="sec-{int(num)}">
      <p class="sec-num">{num}</p>
      <p class="sec-kicker">{kicker}</p>
      <h2>{head}</h2>
      <p class="lede">{lede}</p>
{inner}
{detail(bullets)}
    </section>''')
NEW_BODY = "\n".join(body_out)

# ---------- replace the screen block range
start = html.find('<section class="screen is-active" id="screen-overview">')
if start < 0:
    sys.exit('overview not found')
last = html.rfind('</section>')
html = html[:start] + NEW_BODY + html[last + len('</section>'):]

# ---------- nav
nav_start = html.find('<nav class="sidenav"')
nav_end = html.find('</nav>', nav_start) + len('</nav>')
nav = ['<nav class="sidenav" aria-label="Report sections">',
       '      <p class="navgroup">Report</p>']
for num, kicker, *_ in SECTIONS:
    nav.append(f'      <a class="rail-item" href="#sec-{int(num)}"><span class="rail-n">{num}</span> {kicker}</a>')
nav.append('    </nav>')
html = html[:nav_start] + "\n".join(nav) + html[nav_end:]

# ---------- css additions
css = (P / 'assets/style.css').read_text()
add = '''
/* report view: seven sections, all visible, each with a See more */
.rep-sec{max-width:1180px;margin:0 auto;padding:56px 32px 8px;border-top:1px solid var(--line,#e2e8f0)}
.rep-sec:first-of-type{border-top:0}
.sec-num{font:600 12px/1 ui-monospace,monospace;letter-spacing:.14em;color:#0073AB;margin:0 0 6px}
.sec-kicker{font:500 13px/1.3 inherit;letter-spacing:.06em;text-transform:uppercase;color:#64748b;margin:0 0 14px}
.rep-sec h2{font-size:30px;line-height:1.22;max-width:26ch;margin:0 0 14px;letter-spacing:-.01em}
.rep-sec > .lede{max-width:62ch;margin:0 0 26px;color:#334155}
.rep-sec .secsub{font-size:15px;text-transform:uppercase;letter-spacing:.08em;color:#64748b;margin:34px 0 6px}
.see-more{margin:22px 0 0;max-width:72ch}
.see-more summary{cursor:pointer;font-weight:600;color:#0073AB;padding:6px 0}
.see-more ul{margin:8px 0 0 18px;color:#334155}
.see-more li{margin:0 0 6px}
.rail-n{font:600 11px/1 ui-monospace,monospace;color:#94a3b8;margin-right:6px}
'''
if '.rep-sec' not in css:
    (P / 'assets/style.css').write_text(css + add)

(P / 'index.html').write_text(html)
print('dashboard restructured:', len(html), 'chars;', html.count('rep-sec'), 'sections;', html.count('chart-'), 'chart refs;', len(PANELS), 'panels found')
