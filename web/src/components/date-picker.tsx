import { useState } from "react"
import { CalendarIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { fromDay, toDay } from "@/lib/date-filter"
import { formatDay } from "@/lib/format"

type Props = {
  id?: string
  value: string // "2026-01-31", or "" when there is no date
  onChange: (day: string) => void
}

// A button that opens a calendar for choosing one day.
export function DatePicker({ id, value, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const selected = value ? fromDay(value) : undefined

  function choose(day: string) {
    onChange(day)
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          className="w-full justify-start font-normal"
        >
          <CalendarIcon className="text-muted-foreground" />
          {value ? (
            formatDay(value)
          ) : (
            <span className="text-muted-foreground">Choose a date</span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto gap-1 p-1">
        <Calendar
          mode="single"
          required
          autoFocus
          weekStartsOn={1}
          defaultMonth={selected}
          selected={selected}
          onSelect={(date) => choose(toDay(date))}
        />
        {value && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => choose("")}
          >
            Remove date
          </Button>
        )}
      </PopoverContent>
    </Popover>
  )
}
