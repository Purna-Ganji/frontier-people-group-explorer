const REGION_ALIASES = {
  's. asia': 'South Asia',
  'southern asia': 'South Asia',
  'south asia': 'South Asia',

  'se asia': 'Southeast Asia',
  'south-east asia': 'Southeast Asia',
  'southeast asia': 'Southeast Asia',

  'e. asia': 'East Asia',
  'east asia': 'East Asia',

  'c. asia': 'Central Asia',
  'central asia': 'Central Asia',

  mena: 'Middle East & North Africa',
  'middle east': 'Middle East & North Africa',
  'n. africa & middle east': 'Middle East & North Africa',
  'middle east & north africa': 'Middle East & North Africa',

  ssa: 'Sub-Saharan Africa',
  'africa, sub-saharan': 'Sub-Saharan Africa',
  'sub-saharan africa': 'Sub-Saharan Africa',
}

const NAME_ALIASES = {
  uighur: 'Uyghur',
  uygur: 'Uyghur',
  uyghur: 'Uyghur',

  hmông: 'Hmong',
  "h'mong": 'Hmong',
  hmong: 'Hmong',

  baluch: 'Baloch',
  balochi: 'Baloch',
  baloch: 'Baloch',

  fulbe: 'Fulani',
  fula: 'Fulani',
  fulani: 'Fulani',

  zazaki: 'Zaza',
  zaza: 'Zaza',

  nûristani: 'Nuristani',
  nuristani: 'Nuristani',

  kurdish: 'Kurd',
  kurd: 'Kurd',
}

export function normalizeRegion(region) {
  if (!region) return 'Unknown'

  const key = region.trim().toLowerCase()

  return REGION_ALIASES[key] ?? region.trim()
}

export function normalizeName(name) {
  if (!name) return ''

  const cleaned = name.trim()

  return cleaned
    .split(/\s+/)
    .map(word => {
      const key = word.toLowerCase()
      return NAME_ALIASES[key] ?? word
    })
    .join(' ')
}

const COMPARED_FIELDS = [
  'population',
  'evangelical_percent',
  'bible_status',
  'language',
  'primary_religion',
]

export function groupKey(name, country) {
  return `${normalizeName(name).toLowerCase()}|${(country ?? '').trim().toLowerCase()}`
}

/**
 * Merge records that describe the same people group (same canonical name and
 * country). The first record stays the "primary" record, so filters and counts
 * keep their original behaviour, but every source record is kept and any
 * fields where the sources disagree are listed in `conflicts`.
 */
export function mergeDuplicateGroups(groups) {
  const merged = new Map()

  for (const group of groups) {
    const key = groupKey(group.name, group.country)

    if (!merged.has(key)) {
      merged.set(key, {
        ...group,
        name: normalizeName(group.name),
        country: group.country?.trim() ?? '',
        region: normalizeRegion(group.region),
        duplicateCount: 1,
        sources: [group],
      })
    } else {
      const existing = merged.get(key)
      existing.duplicateCount += 1
      existing.sources.push(group)
    }
  }

  return Array.from(merged.values()).map(group => ({
    ...group,
    conflicts: findConflicts(group.sources),
  }))
}

export function findConflicts(sources) {
  const conflicts = {}

  if (sources.length < 2) return conflicts

  for (const field of COMPARED_FIELDS) {
    const values = [
      ...new Set(sources.map(source => (source[field] ?? '').trim())),
    ]

    if (values.length > 1) conflicts[field] = values
  }

  return conflicts
}

export function parsePopulation(value) {
  if (!value) return null

  const cleaned = value.trim().toLowerCase()

  if (cleaned === 'unknown') return null

  if (cleaned.startsWith('<')) {
    const number = Number(cleaned.replace(/[<,\s]/g, ''))
    return Number.isNaN(number) ? null : number - 1
  }

  if (cleaned.includes('-')) {
    const [min, max] = cleaned
      .split('-')
      .map(part => Number(part.replace(/,/g, '').trim()))

    if (Number.isNaN(min) || Number.isNaN(max)) return null

    return Math.floor((min + max) / 2)
  }

  const number = Number(cleaned.replace(/,/g, ''))

  return Number.isNaN(number) ? null : number
}

export function parseLanguages(value) {
  if (!value) return []

  return value
    .split(';')
    .map(language => language.trim())
    .filter(Boolean)
}

export function normalizeSearchText(value) {
  if (!value) return ''

  return normalizeName(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

export function parseEvangelical(value) {
  if (value === null || value === undefined) return null

  const cleaned = String(value).replace('%', '').trim()

  if (cleaned === '' || cleaned.toLowerCase() === 'unknown') return null

  const number = Number(cleaned)

  return Number.isNaN(number) ? null : number
}
