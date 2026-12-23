import { loadPeopleGroups } from './loadPeopleGroups'
import { mergeDuplicateGroups } from './normalizePeopleGroups'

// Parse and merge once, at module load, instead of on every render.
export const rawGroups = loadPeopleGroups()
export const groups = mergeDuplicateGroups(rawGroups)
