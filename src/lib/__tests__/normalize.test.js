import { describe, expect, it } from 'vitest'
import {
  findConflicts,
  mergeDuplicateGroups,
  normalizeName,
  normalizeRegion,
  normalizeSearchText,
  parseEvangelical,
  parseLanguages,
  parsePopulation,
} from '../normalizePeopleGroups'

describe('normalizeRegion', () => {
  it('maps every spelling to one canonical region', () => {
    expect(normalizeRegion('SSA')).toBe('Sub-Saharan Africa')
    expect(normalizeRegion('Africa, Sub-Saharan')).toBe('Sub-Saharan Africa')
    expect(normalizeRegion(' s. asia ')).toBe('South Asia')
    expect(normalizeRegion('N. Africa & Middle East')).toBe('Middle East & North Africa')
  })

  it('returns Unknown for empty values and keeps unrecognized ones', () => {
    expect(normalizeRegion('')).toBe('Unknown')
    expect(normalizeRegion('Oceania')).toBe('Oceania')
  })
})

describe('normalizeName', () => {
  it('resolves name aliases word by word', () => {
    expect(normalizeName('Uighur')).toBe('Uyghur')
    expect(normalizeName('Zazaki')).toBe('Zaza')
    expect(normalizeName('  Fulbe   Western ')).toBe('Fulani Western')
  })
})

describe('normalizeSearchText', () => {
  it('ignores diacritics, case and aliases', () => {
    expect(normalizeSearchText('Nûristani')).toBe('nuristani')
    expect(normalizeSearchText('UYGUR')).toBe('uyghur')
  })
})

describe('parsePopulation', () => {
  it.each([
    ['1,127,374', 1127374],
    ['608849', 608849],
    ['<1000', 999],
    ['213109-288324', 250716],
    ['unknown', null],
    ['', null],
    [undefined, null],
    ['abc', null],
  ])('parses %j as %j', (input, expected) => {
    expect(parsePopulation(input)).toBe(expected)
  })
})

describe('parseEvangelical', () => {
  it('treats blank and unknown values as missing, not zero', () => {
    expect(parseEvangelical('')).toBeNull()
    expect(parseEvangelical('Unknown')).toBeNull()
    expect(parseEvangelical(undefined)).toBeNull()
  })

  it('parses plain and percent-suffixed numbers', () => {
    expect(parseEvangelical('0.72')).toBe(0.72)
    expect(parseEvangelical('1.5%')).toBe(1.5)
  })
})

describe('parseLanguages', () => {
  it('splits on semicolons and trims', () => {
    expect(parseLanguages('Afar; French')).toEqual(['Afar', 'French'])
    expect(parseLanguages('')).toEqual([])
  })
})

describe('mergeDuplicateGroups', () => {
  const records = [
    { id: 'A', name: 'Zazaki', country: 'Turkey', region: 'MENA', population: '1680000', bible_status: 'None', language: 'Zazaki', evangelical_percent: '0.18', primary_religion: 'Islam' },
    { id: 'B', name: 'Zaza', country: ' turkey ', region: 'Middle East', population: '1445000-1954999', bible_status: 'None', language: 'Zazaki', evangelical_percent: '1.05', primary_religion: 'Islam' },
    { id: 'C', name: 'Zaza', country: 'Iran', region: 'MENA', population: '5000', bible_status: 'None', language: 'Zazaki', evangelical_percent: '0.1', primary_religion: 'Islam' },
  ]

  it('merges by canonical name and country, keeping the first record as primary', () => {
    const merged = mergeDuplicateGroups(records)
    expect(merged).toHaveLength(2)
    const turkey = merged.find(group => group.country === 'Turkey')
    expect(turkey.id).toBe('A')
    expect(turkey.name).toBe('Zaza')
    expect(turkey.duplicateCount).toBe(2)
    expect(turkey.sources.map(source => source.id)).toEqual(['A', 'B'])
  })

  it('reports fields where merged records disagree instead of silently dropping them', () => {
    const turkey = mergeDuplicateGroups(records).find(group => group.country === 'Turkey')
    expect(turkey.conflicts).toEqual({
      population: ['1680000', '1445000-1954999'],
      evangelical_percent: ['0.18', '1.05'],
    })
  })

  it('reports no conflicts for a single record', () => {
    expect(findConflicts([records[0]])).toEqual({})
  })
})
