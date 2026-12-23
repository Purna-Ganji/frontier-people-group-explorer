# People Group Explorer

A lightweight React prototype for exploring, filtering, and shortlisting unreached people groups from a messy real-world dataset.

## Live Demo

https://frontier-people-group-explorer.vercel.app/

## Repository

https://github.com/Purna-Ganji/frontier-people-group-explorer

![CI](https://github.com/Purna-Ganji/frontier-people-group-explorer/actions/workflows/ci.yml/badge.svg)

## What it does

- Cleans and normalizes inconsistent people-group data (17 region spellings into 6 regions, name aliases such as Uighur/Uygur to Uyghur)
- Merges duplicate records and shows exactly where the merged records disagree, instead of silently dropping values
- Interactive world map (d3-geo, TopoJSON) shaded by the number of matching groups per country; click a country to filter
- Search by group name or country (diacritic-insensitive and alias-aware)
- Filters by region, country, religion, language, Bible status, evangelical percentage, and population
- Sorting by name, population, or evangelical percentage
- Shortlist with CSV export
- Filters, sort, and shortlist are kept in the URL so any view can be shared

## Project structure

```
src/
  lib/normalizePeopleGroups.js   parsing, normalization, duplicate merging (pure functions)
  lib/filters.js                 filter, sort, and option logic (pure functions)
  lib/shortlist.js               shareable shortlist links and CSV export
  lib/data.js                    loads and merges the CSV once
  components/CountryMap.jsx      choropleth map
  App.jsx                        UI
  lib/__tests__/                 Vitest unit and dataset tests
```

## Running locally

```bash
npm install
npm run dev     # start the app
npm test        # run the test suite
npm run lint
npm run build
```

GitHub Actions runs lint, tests, and a production build on every push and pull request.

## Time Spent

Approximately 3 hours.

## Hardest Decision

The hardest decision was how aggressively to merge duplicate records. I chose to follow the provided rules exactly and merge only when the canonicalized people-group name and country matched, rather than using fuzzy matching. This reduces the risk of incorrectly combining distinct groups.

## Data quality note

All 19 merged groups contain records that disagree on at least one field (for example, *Uzbek Coastal* appears with populations of 1,740,017 and 5,058,942). The app keeps the first record as the primary values, so filters and the counts above stay stable, and each merged card lists the conflicting values and source record IDs so a researcher can judge them.

## One Thing I Know Is Hacky

The prototype loads the CSV directly in the client and keeps all filtering and reconciliation logic in the frontend. This works well for a dataset of this size, but a larger production system would benefit from moving data processing behind an API or dedicated data layer.

## Correctness

The following counts are checked automatically by `src/lib/__tests__/dataset.test.js` against the real CSV:

- 220 raw records
- 199 distinct groups
- 19 groups with duplicates
- 40 South Asia groups
- 73 groups with population 1M+
- 9 groups with population under 10k
- 39 groups with unknown population
- 26 groups where language includes Arabic
- 134 groups with Islam as the primary religion
- 33 Islam + Sub-Saharan Africa groups
- `uyghur` search returns 2 groups

## AI Usage

I used ChatGPT to help scaffold parts of the React UI, review edge cases in the normalization logic, and speed up implementation of filtering and shareable URL state. I manually checked the generated logic against the provided challenge rules and corrected assumptions when the initial implementation did not match the expected counts.
