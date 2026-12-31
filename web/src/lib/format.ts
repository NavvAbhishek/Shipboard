import { fromDay } from "./date-filter"
import type { Repository } from "./types"

// What we call a repository on screen: its nickname, or its name if it has none.
export function repositoryLabel(repository: Repository) {
  return repository.nickname || repository.name
}

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" })

// "2 hours ago", "yesterday", "3 days ago"; after a month, the date.
export function timeAgo(isoDate: string) {
  const seconds = (new Date(isoDate).getTime() - Date.now()) / 1000
  const minutes = seconds / 60
  const hours = minutes / 60
  const days = hours / 24

  if (minutes > -1) return "just now"
  if (hours > -1) return relative.format(Math.ceil(minutes), "minute")
  if (days > -1) return relative.format(Math.ceil(hours), "hour")
  if (days > -30) return relative.format(Math.ceil(days), "day")
  return new Date(isoDate).toLocaleDateString("en", { dateStyle: "medium" })
}

// "2026-12-28" -> "Dec 28, 2026"
export function formatDay(day: string) {
  return fromDay(day).toLocaleDateString("en", { dateStyle: "medium" })
}

export function fullDate(isoDate: string) {
  return new Date(isoDate).toLocaleString("en", {
    dateStyle: "medium",
    timeStyle: "short",
  })
}

// countOf(1, "branch", "branches") -> "1 branch"
export function countOf(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`
}
