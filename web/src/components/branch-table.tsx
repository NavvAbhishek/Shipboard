import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react"

import type { OpenDialog } from "@/pages/branches-page"
import { StageControl } from "@/components/stage-control"
import { EmptyState } from "@/components/states"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { isDateLimited } from "@/lib/date-filter"
import { matchesFilters, type Filters } from "@/lib/filters"
import { countOf, fullDate, repositoryLabel, timeAgo } from "@/lib/format"
import type { Branch, Repository } from "@/lib/types"

type Props = {
  repositories: Repository[]
  branches: Branch[]
  filters: Filters
  onClearFilters: () => void
  onOpenDialog: (dialog: OpenDialog) => void
}

export function BranchTable({
  repositories,
  branches,
  filters,
  onClearFilters,
  onOpenDialog,
}: Props) {
  const isNarrowed =
    filters.search.trim() !== "" ||
    filters.type !== "all" ||
    filters.stage !== "all" ||
    isDateLimited(filters.date)

  const groups = repositories
    .filter(
      (repository) =>
        filters.repositoryId === "all" ||
        filters.repositoryId === String(repository.id)
    )
    .map((repository) => ({
      repository,
      branches: branches.filter(
        (branch) =>
          branch.repository_id === repository.id &&
          matchesFilters(branch, filters)
      ),
    }))
    // Show empty repositories, except while searching or filtering branches.
    .filter((group) => group.branches.length > 0 || !isNarrowed)

  if (groups.length === 0) {
    return (
      <EmptyState
        title="No branches match"
        text="Try a different name, or clear the filters to see everything."
      >
        <Button variant="outline" onClick={onClearFilters}>
          Clear filters
        </Button>
      </EmptyState>
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Table className="min-w-4xl table-fixed">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-[32%] pl-4">Branch</TableHead>
            <TableHead className="w-20">Type</TableHead>
            <TableHead className="w-44 pl-10">Stage</TableHead>
            <TableHead>Notes</TableHead>
            <TableHead className="w-32">Last updated</TableHead>
            <TableHead className="w-24 pr-4 text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        {groups.map(({ repository, branches }) => (
          <TableBody
            key={repository.id}
            className="border-b last:border-b-0"
            aria-label={repositoryLabel(repository)}
          >
            <TableRow className="bg-muted/60 hover:bg-muted/60">
              <TableCell colSpan={4} className="py-1.5 pl-4">
                <span className="flex items-baseline gap-2">
                  <span className="truncate font-semibold">
                    {repositoryLabel(repository)}
                  </span>
                  {repository.nickname && (
                    <span className="truncate text-xs text-muted-foreground">
                      {repository.name}
                    </span>
                  )}
                  <span className="shrink-0 text-muted-foreground">
                    {countOf(branches.length, "branch", "branches")}
                  </span>
                </span>
              </TableCell>
              <TableCell colSpan={2} className="py-1.5 pr-4">
                <div className="flex justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Add branch"
                    aria-label={`Add branch to ${repositoryLabel(repository)}`}
                    onClick={() =>
                      onOpenDialog({
                        kind: "branch",
                        repositoryId: repository.id,
                      })
                    }
                  >
                    <PlusIcon />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Edit repository"
                    aria-label={`Edit ${repositoryLabel(repository)}`}
                    onClick={() =>
                      onOpenDialog({ kind: "repository", repository })
                    }
                  >
                    <PencilIcon />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Delete repository"
                    aria-label={`Delete ${repositoryLabel(repository)}`}
                    onClick={() =>
                      onOpenDialog({ kind: "delete-repository", repository })
                    }
                  >
                    <Trash2Icon />
                  </Button>
                </div>
              </TableCell>
            </TableRow>

            {branches.length === 0 && (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={6}
                  className="py-4 pl-4 text-muted-foreground"
                >
                  No branches yet. Use the + button to add one, or Bulk add to
                  paste several.
                </TableCell>
              </TableRow>
            )}

            {branches.map((branch) => (
              <TableRow key={branch.id}>
                <TableCell className="pl-4 font-mono text-[0.8rem] break-all whitespace-normal">
                  {branch.name}
                </TableCell>
                <TableCell className="capitalize">{branch.type}</TableCell>
                <TableCell>
                  <StageControl branch={branch} />
                </TableCell>
                <TableCell className="whitespace-normal text-muted-foreground">
                  <span
                    className="line-clamp-2 wrap-break-word"
                    title={branch.notes}
                  >
                    {branch.notes}
                  </span>
                </TableCell>
                <TableCell
                  className="text-muted-foreground"
                  title={fullDate(branch.updated_at)}
                >
                  {timeAgo(branch.updated_at)}
                </TableCell>
                <TableCell className="pr-4">
                  <div className="flex justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title="Edit branch"
                      aria-label={`Edit ${branch.name}`}
                      onClick={() => onOpenDialog({ kind: "branch", branch })}
                    >
                      <PencilIcon />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title="Delete branch"
                      aria-label={`Delete ${branch.name}`}
                      onClick={() =>
                        onOpenDialog({ kind: "delete-branch", branch })
                      }
                    >
                      <Trash2Icon />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        ))}
      </Table>
    </div>
  )
}
