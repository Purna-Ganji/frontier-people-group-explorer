import { describe, expect, it } from 'vitest'
import { EMPTY_FILTERS, filterGroups, sortGroups, countByCountry } from '../filters'
import { parseShortlistParam, shortlistToCsv } from '../shortlist'

const groups = [
  { id: 'PG-1', name: 'Alpha', country: 'Nepal', region: 'South Asia', primary_religion: 'Hinduism', population: '5000', language: 'Nepali', evangelical_percent: '', bible_status: 'None' },
  { id: 'PG-2', name: 'Beta', country: 'India', region: 'South Asia', primary_religion: 'Islam', population: '2000000', language: 'Urdu; Arabic', evangelical_percent: '0.4', bible_status: 'Portions' },
  { id: 'PG-3', name: 'Gamma-Delta', country: 'Chad', region: 'Sub-Saharan Africa', primary_religion: 'Islam', population: 'unknown', language: 'Arabic', evangelical_percent: '6', bible_status: 'New Testament' },
]

const run = filters => filterGroups(groups, { ...EMPTY_FILTERS, ...filters }).map(g => g.id)

describe('filterGroups', () => {
  it('does not count a blank evangelical % as under 1%', () => {
    expect(run({ evangelical: 'under1' })).toEqual(['PG-2'])
  })

  it('combines filters with AND', () => {
    expect(run({ religion: 'islam', language: 'Arabic' })).toEqual(['PG-2', 'PG-3'])
    expect(run({ religion: 'islam', population: 'unknown' })).toEqual(['PG-3'])
  })

  it('searches names and countries', () => {
    expect(run({ search: 'chad' })).toEqual(['PG-3'])
    expect(run({ search: 'gamma' })).toEqual(['PG-3'])
  })
})

describe('sortGroups', () => {
  it('sorts by population with unknowns last', () => {
    expect(sortGroups(groups, 'populationDesc').map(g => g.id)).toEqual(['PG-2', 'PG-1', 'PG-3'])
  })

  it('sorts by evangelical % with missing values last', () => {
    expect(sortGroups(groups, 'evangelicalAsc').map(g => g.id)).toEqual(['PG-2', 'PG-3', 'PG-1'])
  })
})

describe('countByCountry', () => {
  it('counts groups per country', () => {
    expect(countByCountry(groups).get('Nepal')).toBe(1)
  })
})

describe('shortlist links', () => {
  it('reads id lists and drops unknown ids', () => {
    expect(parseShortlistParam('PG-1,PG-9,PG-3', groups)).toEqual(['PG-1', 'PG-3'])
  })

  it('still understands the old JSON name-country links, even with hyphenated names', () => {
    expect(parseShortlistParam('["Gamma-Delta-Chad"]', groups)).toEqual(['PG-3'])
  })

  it('exports CSV and quotes values that contain commas or quotes', () => {
    const csv = shortlistToCsv([{ ...groups[1], name: 'Beta, "North"' }])
    const [header, row] = csv.split('\n')
    expect(header.startsWith('id,name,country')).toBe(true)
    expect(row).toContain('"Beta, ""North"""')
  })
})
