import { useEffect, useMemo, useState } from 'react'
import { groups } from './lib/data'
import {
  EMPTY_FILTERS,
  EVANGELICAL_RANGES,
  POPULATION_RANGES,
  SORTS,
  countByCountry,
  filterGroups,
  getFilterOptions,
  sortGroups,
} from './lib/filters'
import { parseLanguages, parsePopulation } from './lib/normalizePeopleGroups'
import { parseShortlistParam, shortlistToCsv } from './lib/shortlist'
import CountryMap from './components/CountryMap'
import './App.css'

const OPTIONS = getFilterOptions(groups)
const ALL_COUNTRIES = OPTIONS.countries
const GROUPS_BY_ID = new Map(groups.map(group => [group.id, group]))

const FIELD_LABELS = {
  population: 'Population',
  evangelical_percent: 'Evangelical %',
  bible_status: 'Bible status',
  language: 'Language',
  primary_religion: 'Religion',
}

function readUrlState() {
  const params = new URLSearchParams(window.location.search)
  const filters = { ...EMPTY_FILTERS }
  for (const key of Object.keys(EMPTY_FILTERS)) {
    filters[key] = params.get(key) ?? ''
  }
  return {
    filters,
    sort: SORTS[params.get('sort')] ? params.get('sort') : 'name',
    shortlist: parseShortlistParam(params.get('shortlist'), groups),
  }
}

function Select({ label, value, onChange, allLabel, options }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={e => onChange(e.target.value)}>
        <option value="">{allLabel}</option>
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
    </label>
  )
}

const asOptions = values => values.map(value => [value, value])
const rangeOptions = ranges => Object.entries(ranges).map(([key, range]) => [key, range.label])

function GroupCard({ group, selected, onToggle }) {
  const population = parsePopulation(group.population)
  const languages = parseLanguages(group.language)
  const conflictFields = Object.keys(group.conflicts)

  return (
    <article className={selected ? 'card selected' : 'card'}>
      <h3>{group.name}</h3>
      <p className="location">
        {group.country || 'Unknown country'} · {group.region || 'Unknown region'}
      </p>

      <dl>
        <dt>Population</dt>
        <dd>{population !== null ? population.toLocaleString() : 'Unknown'}</dd>
        <dt>Religion</dt>
        <dd>{group.primary_religion || 'Unknown'}</dd>
        <dt>Languages</dt>
        <dd>{languages.length ? languages.join(', ') : 'Unknown'}</dd>
        <dt>Bible status</dt>
        <dd>{group.bible_status || 'Unknown'}</dd>
        <dt>Evangelical</dt>
        <dd>{group.evangelical_percent ? `${group.evangelical_percent}%` : 'Unknown'}</dd>
      </dl>

      {group.duplicateCount > 1 && (
        <details className="duplicate">
          <summary>
            Merged from {group.duplicateCount} records
            {conflictFields.length > 0 && ` · ${conflictFields.length} field(s) disagree`}
          </summary>
          <p className="hint">Values shown above come from the first record ({group.id}).</p>
          {conflictFields.length > 0 && (
            <ul>
              {conflictFields.map(field => (
                <li key={field}>
                  <strong>{FIELD_LABELS[field]}:</strong>{' '}
                  {group.conflicts[field].map(value => value || '(blank)').join(' vs. ')}
                </li>
              ))}
            </ul>
          )}
          <p className="hint">Source records: {group.sources.map(source => source.id).join(', ')}</p>
        </details>
      )}

      <button type="button" onClick={() => onToggle(group.id)} aria-pressed={selected}>
        {selected ? 'Remove from shortlist' : 'Add to shortlist'}
      </button>
    </article>
  )
}

function App() {
  const [initial] = useState(readUrlState)
  const [filters, setFilters] = useState(initial.filters)
  const [sort, setSort] = useState(initial.sort)
  const [shortlistIds, setShortlistIds] = useState(initial.shortlist)
  const [copied, setCopied] = useState(false)

  const setFilter = key => value => setFilters(current => ({ ...current, [key]: value }))

  useEffect(() => {
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(filters)) {
      if (value) params.set(key, value)
    }
    if (sort !== 'name') params.set('sort', sort)
    if (shortlistIds.length > 0) params.set('shortlist', shortlistIds.join(','))

    const query = params.toString()
    window.history.replaceState(null, '', query ? `${window.location.pathname}?${query}` : window.location.pathname)
  }, [filters, sort, shortlistIds])

  const filteredGroups = useMemo(() => sortGroups(filterGroups(groups, filters), sort), [filters, sort])

  // The map shows counts for every filter except the country filter itself,
  // so you can see where else matching groups live before picking a country.
  const mapCounts = useMemo(
    () => countByCountry(filterGroups(groups, { ...filters, country: '' })),
    [filters]
  )

  const shortlist = shortlistIds.map(id => GROUPS_BY_ID.get(id)).filter(Boolean)
  const activeFilterCount = Object.values(filters).filter(Boolean).length

  function toggleShortlist(id) {
    setShortlistIds(current =>
      current.includes(id) ? current.filter(item => item !== id) : [...current, id]
    )
  }

  async function copyShareLink() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.error('Unable to copy link:', error)
    }
  }

  function downloadShortlist() {
    const blob = new Blob([shortlistToCsv(shortlist)], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'people-group-shortlist.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="app">
      <header>
        <h1>People Group Explorer</h1>
        <p>Explore unreached people groups and build a shortlist for prayer and further research.</p>
      </header>

      <CountryMap
        counts={mapCounts}
        allCountries={ALL_COUNTRIES}
        selected={filters.country}
        onSelect={setFilter('country')}
      />

      <section className="controls" aria-label="Filters">
        <label className="field search">
          <span>Search</span>
          <input
            type="search"
            placeholder="Group or country, e.g. Uyghur"
            value={filters.search}
            onChange={e => setFilter('search')(e.target.value)}
          />
        </label>
        <Select label="Region" value={filters.region} onChange={setFilter('region')} allLabel="All regions" options={asOptions(OPTIONS.regions)} />
        <Select label="Country" value={filters.country} onChange={setFilter('country')} allLabel="All countries" options={asOptions(OPTIONS.countries)} />
        <Select label="Religion" value={filters.religion} onChange={setFilter('religion')} allLabel="All religions" options={asOptions(OPTIONS.religions)} />
        <Select label="Language" value={filters.language} onChange={setFilter('language')} allLabel="All languages" options={asOptions(OPTIONS.languages)} />
        <Select label="Bible status" value={filters.bible} onChange={setFilter('bible')} allLabel="All statuses" options={asOptions(OPTIONS.bibleStatuses)} />
        <Select label="Evangelical %" value={filters.evangelical} onChange={setFilter('evangelical')} allLabel="Any" options={rangeOptions(EVANGELICAL_RANGES)} />
        <Select label="Population" value={filters.population} onChange={setFilter('population')} allLabel="Any" options={rangeOptions(POPULATION_RANGES)} />

        <div className="actions">
          <button type="button" onClick={() => setFilters(EMPTY_FILTERS)} disabled={activeFilterCount === 0}>
            Clear filters{activeFilterCount ? ` (${activeFilterCount})` : ''}
          </button>
          <button type="button" onClick={copyShareLink}>
            {copied ? 'Link copied ✓' : 'Copy share link'}
          </button>
        </div>
      </section>

      <main className="layout">
        <section className="results" aria-live="polite">
          <div className="results-header">
            <h2>
              {filteredGroups.length} of {groups.length} groups
            </h2>
            <label className="field inline">
              <span>Sort by</span>
              <select value={sort} onChange={e => setSort(e.target.value)}>
                {Object.entries(SORTS).map(([key, option]) => (
                  <option key={key} value={key}>{option.label}</option>
                ))}
              </select>
            </label>
          </div>

          {filteredGroups.length === 0 ? (
            <div className="empty">
              <p>No groups match these filters.</p>
              <button type="button" onClick={() => setFilters(EMPTY_FILTERS)}>Clear filters</button>
            </div>
          ) : (
            <div className="grid">
              {filteredGroups.map(group => (
                <GroupCard
                  key={group.id}
                  group={group}
                  selected={shortlistIds.includes(group.id)}
                  onToggle={toggleShortlist}
                />
              ))}
            </div>
          )}
        </section>

        <aside className="shortlist">
          <h2>Shortlist</h2>
          <p>{shortlist.length} selected</p>
          {shortlist.length === 0 && <p className="hint">Add groups to compare and share them.</p>}

          {shortlist.map(group => (
            <div className="shortlist-item" key={group.id}>
              <div>
                <strong>{group.name}</strong>
                <span>{group.country}</span>
              </div>
              <button type="button" onClick={() => toggleShortlist(group.id)} aria-label={`Remove ${group.name}`}>
                Remove
              </button>
            </div>
          ))}

          {shortlist.length > 0 && (
            <button type="button" className="primary" onClick={downloadShortlist}>
              Download CSV
            </button>
          )}
        </aside>
      </main>
    </div>
  )
}

export default App
