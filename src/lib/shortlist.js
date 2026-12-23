// Shortlist entries are stored by record id (e.g. "PG-1035"), which is stable
// and URL-safe. Older links used JSON arrays of "name-country" keys; those are
// still understood so previously shared links keep working.
export function parseShortlistParam(value, groups) {
  if (!value) return []

  let keys

  if (value.trim().startsWith('[')) {
    try {
      const legacy = JSON.parse(value)
      if (!Array.isArray(legacy)) return []
      return groups
        .filter(group => legacy.includes(`${group.name}-${group.country}`))
        .map(group => group.id)
    } catch {
      return []
    }
  } else {
    keys = value.split(',').map(key => key.trim()).filter(Boolean)
  }

  const known = new Set(groups.map(group => group.id))
  return keys.filter(key => known.has(key))
}

export function shortlistToCsv(groups) {
  const columns = [
    'id', 'name', 'country', 'region', 'primary_religion',
    'population', 'language', 'evangelical_percent', 'bible_status',
  ]
  const escape = value => {
    const text = String(value ?? '')
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  return [
    columns.join(','),
    ...groups.map(group => columns.map(column => escape(group[column])).join(',')),
  ].join('\n')
}
