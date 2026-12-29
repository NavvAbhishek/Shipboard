export type DateFilter = {
  period: "all" | "week" | "month" | "range"
  // Used only when the period is "range", as "2026-01-31". Empty means no limit.
  from: string
  to: string
}

export const ANY_DATE: DateFilter = { period: "all", from: "", to: "" }

// The day in the Mac's own time zone, e.g. "2026-01-31".
// Days written like this can be compared with < and >.
export function toDay(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${date.getFullYear()}-${month}-${day}`
}

// The opposite of toDay: midnight at the start of that day.
export function fromDay(day: string) {
  return new Date(`${day}T00:00`)
}

// The first and last day the filter allows. Empty means no limit.
function getLimits({ period, from, to }: DateFilter) {
  const today = new Date()

  if (period === "week") {
    // Weeks start on Monday. getDay() is 0 on Sunday and 1 on Monday.
    const daysSinceMonday = (today.getDay() + 6) % 7
    const monday = new Date(today)
    monday.setDate(today.getDate() - daysSinceMonday)
    return { first: toDay(monday), last: "" }
  }
  if (period === "month") {
    const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
    return { first: toDay(firstOfMonth), last: "" }
  }
  if (period === "range") return { first: from, last: to }
  return { first: "", last: "" }
}

export function matchesDate(isoDate: string, filter: DateFilter) {
  const { first, last } = getLimits(filter)
  const day = toDay(new Date(isoDate))
  return (!first || day >= first) && (!last || day <= last)
}

// False for "Any date", and for a range with no dates chosen yet.
export function isDateLimited(filter: DateFilter) {
  const { first, last } = getLimits(filter)
  return Boolean(first || last)
}
