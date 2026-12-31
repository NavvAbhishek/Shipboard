import { ANY_DATE, matchesDate, type DateFilter } from "./date-filter"
import type { Branch, Stage } from "./types"

export type Filters = {
  search: string
  repositoryId: string // "all" or a repository id
  stage: Stage | "all"
  date: DateFilter
}

export const NO_FILTERS: Filters = {
  search: "",
  repositoryId: "all",
  stage: "all",
  date: ANY_DATE,
}

export function matchesFilters(branch: Branch, filters: Filters) {
  const search = filters.search.trim().toLowerCase()
  return (
    branch.name.toLowerCase().includes(search) &&
    (filters.repositoryId === "all" ||
      filters.repositoryId === String(branch.repository_id)) &&
    (filters.stage === "all" || filters.stage === branch.stage) &&
    matchesDate(branch.updated_at, filters.date)
  )
}
