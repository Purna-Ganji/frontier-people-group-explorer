// Regression tests for the counts listed in the README, run against the real CSV.
import { describe, expect, it } from 'vitest'
import { groups, rawGroups } from '../data'
import { filterGroups, EMPTY_FILTERS } from '../filters'
import { parseLanguages } from '../normalizePeopleGroups'

const count = filters => filterGroups(groups, { ...EMPTY_FILTERS, ...filters }).length

describe('dataset counts', () => {
  it('loads 220 raw records and merges them into 199 groups', () => {
    expect(rawGroups).toHaveLength(220)
    expect(groups).toHaveLength(199)
  })

  it('finds 19 groups built from duplicate records', () => {
    expect(groups.filter(group => group.duplicateCount > 1)).toHaveLength(19)
  })

  it('matches the documented filter counts', () => {
    expect(count({ region: 'South Asia' })).toBe(40)
    expect(count({ population: '1mplus' })).toBe(73)
    expect(count({ population: 'under10k' })).toBe(9)
    expect(count({ population: 'unknown' })).toBe(39)
    expect(count({ religion: 'Islam' })).toBe(134)
    expect(count({ religion: 'Islam', region: 'Sub-Saharan Africa' })).toBe(33)
    expect(count({ search: 'uyghur' })).toBe(2)
  })

  it('finds 26 groups whose languages include Arabic', () => {
    const withArabic = groups.filter(group =>
      parseLanguages(group.language).some(language => /arabic/i.test(language))
    )
    expect(withArabic).toHaveLength(26)
  })

  it('gives every merged group a unique id', () => {
    expect(new Set(groups.map(group => group.id)).size).toBe(groups.length)
  })
})
