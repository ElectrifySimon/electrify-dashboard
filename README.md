<p align="center">
  <img src="assets/logo.png" alt="" width="72" height="72">
</p>

<h1 align="center">Electrify dashboard</h1>

<p align="center">The peak moves to another hour, and capacity follows it.</p>

<p align="center">
  <a href="https://electrifysimon.github.io/electrify-dashboard/"><img alt="live" src="https://img.shields.io/badge/live-open-FFB020?style=flat-square&labelColor=3A434E"></a>
  <img alt="licence" src="https://img.shields.io/badge/licence-MIT-2A323C?style=flat-square&labelColor=3A434E">
  <img alt="stack" src="https://img.shields.io/badge/static%20%2B%20ECharts-2A323C?style=flat-square&labelColor=3A434E">
  <img alt="last commit" src="https://img.shields.io/github/last-commit/ElectrifySimon/electrify-dashboard?style=flat-square&color=2A323C&labelColor=3A434E">
</p>

<p align="center">
  <img src="assets/screenshot.png" alt="Electrify dashboard" width="900">
</p>

A dashboard on how electrification changes the shape of a country's demand, and why that timing now enters the capacity decision. Seven views carry one argument about the shape of demand. They move from when demand arrives and which drivers set a profile, through the family of curves a country actually has and its residual demand once wind and solar are subtracted, to the effect of compressing a year into time slices. A final view counts the share of flexible capacity that meets the adequacy test.

| Field | Value |
|---|---|
| What it is | Seven-view dashboard on demand profiles and the capacity decision |
| Views | When demand arrives, demand drivers, family of curves, residual demand, time slices, priorities, capacity credit |
| Data | Figure series in `assets/data.js`, computed series in `assets/derived.js` |
| Live page | https://electrifysimon.github.io/electrify-dashboard/ |
| Stack | Static HTML, Apache ECharts, Figtree |
| Build | None; the repository holds the published page and its assets |
| Server | None; every series ships with the page |

## Interface

A tab rail switches the seven views, and each tab carries a one-line statement of what its view proves. Charts redraw on selection, and the working numbers print beside the plot instead of hiding in a tooltip. An opening view sets the argument, that the peak hour moves under electrification, and the remaining views test that claim from a different angle.

## Data sources

Figure series ship in `assets/data.js`, computed series in `assets/derived.js`, and the charts read both without a network call. Every number on the page traces to the workbook the page was built from, and no series is fetched at runtime.

## Constraints

Numbers belong to the workbook vintage and are not refreshed by the page, and time-slice findings depend on the compression tested, so a different slice count moves the peak. Flexible capacity counts against a stated need, which makes the adequacy result follow that assumption and not a measured margin.

## Licence

The code in this repository is MIT licensed; see LICENSE. Third-party data republished here remains subject to the terms of its original publisher, and those terms, not the MIT licence, govern its reuse.
