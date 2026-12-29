import { CalendarIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { fromDay, toDay } from "@/lib/date-filter"

const format = new Intl.DateTimeFormat("en", { dateStyle: "medium" })

// Days are text like "2026-01-31". Empty means not chosen yet.
type Range = { from: string; to: string }

type Props = Range & { onChange: (range: Range) => void }

// A button that opens a calendar. The first click picks the start,
// the second picks the end, and the next one starts a new range.
export function DateRangePicker({ from, to, onChange }: Props) {
  const start = from ? fromDay(from) : undefined
  const end = to ? fromDay(to) : undefined

  let label = "Choose dates"
  if (start && end) label = format.formatRange(start, end)
  else if (start) label = `From ${format.format(start)}`

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className="font-normal">
          <CalendarIcon className="text-muted-foreground" />
          {label}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-1">
        <Calendar
          mode="range"
          resetOnSelect
          weekStartsOn={1}
          defaultMonth={start}
          selected={{ from: start, to: end }}
          onSelect={(range) =>
            onChange({
              from: range?.from ? toDay(range.from) : "",
              to: range?.to ? toDay(range.to) : "",
            })
          }
        />
      </PopoverContent>
    </Popover>
  )
}
