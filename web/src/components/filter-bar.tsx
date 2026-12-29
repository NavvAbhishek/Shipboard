import { SearchIcon } from "lucide-react"

import { DateFilterSelect } from "@/components/date-filter-select"
import { OptionSelect } from "@/components/option-select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NO_FILTERS, type Filters } from "@/lib/filters"
import { repositoryLabel } from "@/lib/format"
import { STAGES, TYPES, type Repository } from "@/lib/types"

type Props = {
  filters: Filters
  onChange: (filters: Filters) => void
  repositories: Repository[]
}

export function FilterBar({ filters, onChange, repositories }: Props) {
  const isFiltering =
    filters.search !== "" ||
    filters.repositoryId !== "all" ||
    filters.type !== "all" ||
    filters.stage !== "all" ||
    filters.date.period !== "all"

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative w-full sm:w-72">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          aria-label="Search by branch name"
          placeholder="Search by branch name"
          className="pl-8"
          value={filters.search}
          onChange={(event) =>
            onChange({ ...filters, search: event.target.value })
          }
        />
      </div>
      <OptionSelect
        label="Filter by repository"
        className="max-w-56"
        value={filters.repositoryId}
        onChange={(repositoryId) => onChange({ ...filters, repositoryId })}
        options={[
          { value: "all", label: "All repositories" },
          ...repositories.map((r) => ({
            value: String(r.id),
            label: repositoryLabel(r),
          })),
        ]}
      />
      <OptionSelect
        label="Filter by type"
        value={filters.type}
        onChange={(type) => onChange({ ...filters, type })}
        options={[{ value: "all", label: "All types" }, ...TYPES]}
      />
      <OptionSelect
        label="Filter by stage"
        value={filters.stage}
        onChange={(stage) => onChange({ ...filters, stage })}
        options={[{ value: "all", label: "All stages" }, ...STAGES]}
      />
      <DateFilterSelect
        value={filters.date}
        onChange={(date) => onChange({ ...filters, date })}
      />
      {isFiltering && (
        <Button variant="ghost" onClick={() => onChange(NO_FILTERS)}>
          Clear filters
        </Button>
      )}
    </div>
  )
}
