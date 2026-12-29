import { useState } from "react"
import { cn } from "cn"
import { BugIcon, SearchIcon, SparklesIcon } from "lucide-react"

import { DateFilterSelect } from "@/components/date-filter-select"
import { OptionSelect } from "@/components/option-select"
import { PageHeader } from "@/components/page-header"
import { EmptyState, ErrorState, LoadingState } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ANY_DATE, matchesDate, type DateFilter } from "@/lib/date-filter"
import { fullDate, repositoryLabel, timeAgo } from "@/lib/format"
import { useTrackerData } from "@/lib/queries"
import {
  STAGES,
  TYPES,
  type Branch,
  type Repository,
  type Stage,
} from "@/lib/types"
import type { ThemeProps } from "@/lib/use-theme"

const STAGE_COLORS: Record<Stage, string> = {
  developing: "text-developing",
  production: "text-production",
}

// A view-only board: one column per stage, one card per branch.
export function OverviewPage(themeProps: ThemeProps) {
  const { repositories, branches, error, reload } = useTrackerData()
  const [search, setSearch] = useState("")
  const [repositoryId, setRepositoryId] = useState("all") // or a repository id
  const [date, setDate] = useState<DateFilter>(ANY_DATE)
  const isFiltering =
    search !== "" || repositoryId !== "all" || date.period !== "all"

  function clearFilters() {
    setSearch("")
    setRepositoryId("all")
    setDate(ANY_DATE)
  }

  function renderContent() {
    if (!repositories || !branches) {
      if (!error) return <LoadingState />
      return <ErrorState message={error.message} onRetry={reload} />
    }
    if (repositories.length === 0) {
      return (
        <EmptyState
          title="No repositories yet"
          text="Add a repository on the Branches page and it will show up here."
        >
          <Button asChild variant="outline">
            <a href="#branches">Go to Branches</a>
          </Button>
        </EmptyState>
      )
    }

    // The search box finds a repository by its name or its nickname.
    const searchText = search.trim().toLowerCase()
    const shown = repositories.filter(
      (repository) =>
        [repository.name, repositoryLabel(repository)].some((text) =>
          text.toLowerCase().includes(searchText)
        ) &&
        (repositoryId === "all" || repositoryId === String(repository.id))
    )
    return (
      <>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-72">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              aria-label="Filter by repository name"
              placeholder="Filter by repository name"
              className="pl-8"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <OptionSelect
            label="Choose a repository"
            className="max-w-full"
            value={repositoryId}
            onChange={setRepositoryId}
            options={[
              { value: "all", label: "All repositories" },
              ...repositories.map((r) => ({
                value: String(r.id),
                label: repositoryLabel(r),
              })),
            ]}
          />
          <DateFilterSelect value={date} onChange={setDate} />
          {isFiltering && (
            <Button variant="ghost" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
        </div>
        {shown.length === 0 ? (
          <EmptyState
            title="No repositories match"
            text="Try a different name, or clear the filters to see everything."
          >
            <Button variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          </EmptyState>
        ) : (
          <Board
            repositories={shown}
            branches={branches.filter((branch) =>
              matchesDate(branch.updated_at, date)
            )}
          />
        )}
      </>
    )
  }

  return (
    <>
      <PageHeader page="overview" {...themeProps} />
      <main className="flex flex-col gap-4">{renderContent()}</main>
    </>
  )
}

type BoardProps = { repositories: Repository[]; branches: Branch[] }

function Board({ repositories, branches }: BoardProps) {
  // Go repository by repository, so cards from the same one stay together.
  const cards = repositories.flatMap((repository) =>
    branches
      .filter((branch) => branch.repository_id === repository.id)
      .map((branch) => ({ branch, repository }))
  )

  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-lg grid-cols-2 items-start gap-4">
        {STAGES.map((stage) => {
          const stageCards = cards.filter(
            ({ branch }) => branch.stage === stage.value
          )
          return (
            <section
              key={stage.value}
              aria-label={stage.label}
              className="flex max-h-[calc(100svh-11rem)] min-h-40 flex-col rounded-xl bg-muted"
            >
              <h2 className="flex items-baseline gap-2 px-4 pt-3 pb-2 text-sm font-medium">
                {stage.label}
                <span
                  className={cn(
                    "font-semibold tabular-nums",
                    STAGE_COLORS[stage.value]
                  )}
                >
                  {stageCards.length}
                </span>
              </h2>
              {stageCards.length === 0 ? (
                <p className="px-4 py-2 text-sm text-muted-foreground">
                  No branches here
                </p>
              ) : (
                <ul className="flex min-h-0 flex-col gap-2 overflow-y-auto px-2 pb-2">
                  {stageCards.map(({ branch, repository }) => (
                    <BranchCard
                      key={branch.id}
                      branch={branch}
                      repository={repository}
                    />
                  ))}
                </ul>
              )}
            </section>
          )
        })}
      </div>
    </div>
  )
}

type BranchCardProps = { branch: Branch; repository: Repository }

function BranchCard({ branch, repository }: BranchCardProps) {
  return (
    <li className="flex flex-col items-start gap-2 rounded-lg border bg-card p-3 text-sm shadow-xs">
      {/* Short notes sit beside the name; long ones wrap onto the next line. */}
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-2">
        <p className="font-mono text-[0.8rem] break-all">{branch.name}</p>
        {branch.notes && (
          <p className="wrap-anywhere whitespace-pre-line text-muted-foreground">
            {branch.notes}
          </p>
        )}
      </div>
      <p
        className="rounded-md border px-2 py-0.5 text-xs font-medium wrap-anywhere"
        title={repository.name}
      >
        {repositoryLabel(repository)}
      </p>
      <div className="flex w-full items-center gap-1.5 text-xs text-muted-foreground">
        {branch.type === "bugfix" ? (
          <BugIcon aria-hidden className="size-4 text-destructive" />
        ) : (
          <SparklesIcon aria-hidden className="size-4 text-feature" />
        )}
        {TYPES.find((type) => type.value === branch.type)?.label}
        <span className="ml-auto" title={fullDate(branch.updated_at)}>
          {timeAgo(branch.updated_at)}
        </span>
      </div>
    </li>
  )
}
