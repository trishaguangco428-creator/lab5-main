// ─── useSearch ───────────────────────────────────────────────────────────────
// Generic search and multi-filter hook for list pages.

import { useState, useMemo } from 'react'

/**
 * @param {Array}    items      - The full dataset to filter
 * @param {Function} filterFn  - (item, { query, filters }) => boolean
 * @param {Object}   initial   - Initial filter values e.g. { status: 'All', zone: 'All' }
 */
export function useSearch(items, filterFn, initial = {}) {
  const [query,   setQuery]   = useState('')
  const [filters, setFilters] = useState(initial)

  const setFilter = (key, value) =>
    setFilters(prev => ({ ...prev, [key]: value }))

  const results = useMemo(() =>
    items.filter(item => filterFn(item, { query, filters }))
  , [items, query, filters, filterFn])

  return { query, setQuery, filters, setFilter, results }
}
