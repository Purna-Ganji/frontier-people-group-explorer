import {
  normalizeSearchText,
  parseEvangelical,
  parseLanguages,
  parsePopulation,
} from './normalizePeopleGroups'

export const EVANGELICAL_RANGES = {
  under1: { label: 'Under 1%', test: v => v < 1 },
  '1to5': { label: '1%–5%', test: v => v >= 1 && v < 5 },
  '5plus': { label: '5%+', test: v => v >= 5 },
}

export const POPULATION_RANGES = {
  under10k: { label: 'Under 10k', test: v => v !== null && v < 10_000 },
  '10kto100k': { label: '10k–100k', test: v => v !== null && v >= 10_000 && v < 100_000 },
  '100kto1m': { label: '100k–1M', test: v => v !== null && v >= 100_000 && v < 1_000_000 },
  '1mplus': { label: '1M+', test: v => v !== null && v >= 1_000_000 },
  unknown: { label: 'Unknown', test: v => v === null },
}

export const SORTS = {
  name: { label: 'Name (A–Z)' },
  populationDesc: { label: 'Population (largest first)' },
  evangelicalAsc: { label: 'Evangelical % (lowest first)' },
}

export const EMPTY_FILTERS = {
  search: '',
  region: '',
  country: '',
  religion: '',
  language: '',
  bible: '',
  evangelical: '',
  population: '',
}

function uniqueSorted(values) {
  return [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b))
}

export function getFilterOptions(groups) {
  return {
    regions: uniqueSorted(groups.map(g => g.region)),
    countries: uniqueSorted(groups.map(g => g.country?.trim())),
    religions: uniqueSorted(groups.map(g => g.primary_religion?.trim())),
    languages: uniqueSorted(groups.flatMap(g => parseLanguages(g.language))),
    bibleStatuses: uniqueSorted(groups.map(g => g.bible_status?.trim())),
  }
}

const same = (a, b) => (a ?? '').trim().toLowerCase() === (b ?? '').trim().toLowerCase()

export function matchesFilters(group, filters) {
  const search = normalizeSearchText(filters.search?.trim())

  if (
    search &&
    !normalizeSearchText(group.name).includes(search) &&
    !normalizeSearchText(group.country).includes(search)
  ) {
    return false
  }

  if (filters.region && group.region !== filters.region) return false
  if (filters.country && !same(group.country, filters.country)) return false
  if (filters.religion && !same(group.primary_religion, filters.religion)) return false
  if (filters.bible && !same(group.bible_status, filters.bible)) return false

  if (
    filters.language &&
    !parseLanguages(group.language).some(item => same(item, filters.language))
  ) {
    return false
  }

  const evangelicalRange = EVANGELICAL_RANGES[filters.evangelical]
  if (evangelicalRange) {
    const value = parseEvangelical(group.evangelical_percent)
    if (value === null || !evangelicalRange.test(value)) return false
  }

  const populationRange = POPULATION_RANGES[filters.population]
  if (populationRange && !populationRange.test(parsePopulation(group.population))) {
    return false
  }

  return true
}

export function filterGroups(groups, filters) {
  return groups.filter(group => matchesFilters(group, filters))
}

export function sortGroups(groups, sort) {
  const sorted = [...groups]

  if (sort === 'populationDesc') {
    sorted.sort(
      (a, b) => (parsePopulation(b.population) ?? -1) - (parsePopulation(a.population) ?? -1)
    )
  } else if (sort === 'evangelicalAsc') {
    sorted.sort(
      (a, b) =>
        (parseEvangelical(a.evangelical_percent) ?? Infinity) -
        (parseEvangelical(b.evangelical_percent) ?? Infinity)
    )
  } else {
    sorted.sort((a, b) => a.name.localeCompare(b.name))
  }

  return sorted
}

export function countByCountry(groups) {
  const counts = new Map()
  for (const group of groups) {
    counts.set(group.country, (counts.get(group.country) ?? 0) + 1)
  }
  return counts
}
