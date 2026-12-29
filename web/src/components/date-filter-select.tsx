import { DateRangePicker } from "@/components/date-range-picker"
import { OptionSelect } from "@/components/option-select"
import type { DateFilter } from "@/lib/date-filter"

const PERIODS: { value: DateFilter["period"]; label: string }[] = [
  { value: "all", label: "Any date" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "range", label: "Date range" },
]

type Props = { value: DateFilter; onChange: (value: DateFilter) => void }

// Filters by last updated date. Choosing "Date range" shows a calendar button.
export function DateFilterSelect({ value, onChange }: Props) {
  return (
    <>
      <OptionSelect
        label="Filter by last updated date"
        value={value.period}
        onChange={(period) => onChange({ ...value, period })}
        options={PERIODS}
      />
      {value.period === "range" && (
        <DateRangePicker
          from={value.from}
          to={value.to}
          onChange={(range) => onChange({ ...value, ...range })}
        />
      )}
    </>
  )
}
