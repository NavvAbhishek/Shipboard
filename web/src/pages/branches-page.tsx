import { useState } from "react"
import { ListPlusIcon, PlusIcon } from "lucide-react"

import { BranchDialog } from "@/components/branch-dialog"
import { BranchTable } from "@/components/branch-table"
import { BulkAddDialog } from "@/components/bulk-add-dialog"
import { DeleteDialog } from "@/components/delete-dialog"
import { FilterBar } from "@/components/filter-bar"
import { PageHeader } from "@/components/page-header"
import { NO_FILTERS, type Filters } from "@/lib/filters"
import { RepositoryDialog } from "@/components/repository-dialog"
import { StageCards } from "@/components/stage-cards"
import { EmptyState, ErrorState, LoadingState } from "@/components/states"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { countOf, repositoryLabel } from "@/lib/format"
import { useTrackerData } from "@/lib/queries"
import type { Branch, Repository } from "@/lib/types"
import type { ThemeProps } from "@/lib/use-theme"

// Which dialog is open, and what it is about.
export type OpenDialog =
  | { kind: "repository"; repository?: Repository }
  | { kind: "branch"; branch?: Branch; repositoryId?: number }
  | { kind: "bulk"; repositoryId?: number }
  | { kind: "delete-repository"; repository: Repository }
  | { kind: "delete-branch"; branch: Branch }

// The page for adding, editing and deleting.
export function BranchesPage(themeProps: ThemeProps) {
  const { repositories, branches, error, isLoading, reload } = useTrackerData()
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [dialog, setDialog] = useState<OpenDialog | null>(null)

  const hasRepositories = Boolean(repositories?.length)
  const closeDialog = () => setDialog(null)

  function renderList() {
    if (!repositories || !branches) {
      if (!error) return <LoadingState />
      return <ErrorState message={error.message} onRetry={reload} />
    }
    if (repositories.length === 0) {
      return (
        <EmptyState
          title="Add your first repository"
          text="Branches are grouped by repository, so start with the one you're working in."
        >
          <Button onClick={() => setDialog({ kind: "repository" })}>
            <PlusIcon /> Add repository
          </Button>
        </EmptyState>
      )
    }
    return (
      <>
        <FilterBar
          filters={filters}
          onChange={setFilters}
          repositories={repositories}
        />
        <BranchTable
          repositories={repositories}
          branches={branches}
          filters={filters}
          onClearFilters={() => setFilters(NO_FILTERS)}
          onOpenDialog={setDialog}
        />
      </>
    )
  }

  return (
    <>
      <PageHeader page="branches" {...themeProps}>
        <Button
          variant="outline"
          disabled={!repositories}
          onClick={() => setDialog({ kind: "repository" })}
        >
          <PlusIcon /> Add repository
        </Button>
        <Button
          variant="outline"
          disabled={!hasRepositories}
          onClick={() => setDialog({ kind: "bulk" })}
        >
          <ListPlusIcon /> Bulk add
        </Button>
        <Button
          disabled={!hasRepositories}
          onClick={() => setDialog({ kind: "branch" })}
        >
          <PlusIcon /> Add branch
        </Button>
      </PageHeader>

      <main className="flex flex-col gap-4">
        <StageCards
          branches={branches}
          isLoading={isLoading}
          selected={filters.stage}
          onSelect={(stage) => setFilters({ ...filters, stage })}
        />
        {renderList()}
      </main>

      {dialog?.kind === "repository" && (
        <RepositoryDialog
          repository={dialog.repository}
          onClose={closeDialog}
        />
      )}
      {dialog?.kind === "branch" && repositories && (
        <BranchDialog
          branch={dialog.branch}
          repositoryId={dialog.repositoryId}
          repositories={repositories}
          onClose={closeDialog}
        />
      )}
      {dialog?.kind === "bulk" && repositories && branches && (
        <BulkAddDialog
          repositoryId={dialog.repositoryId}
          repositories={repositories}
          branches={branches}
          onClose={closeDialog}
        />
      )}
      {dialog?.kind === "delete-branch" && (
        <DeleteDialog
          title="Delete this branch?"
          description={`${dialog.branch.name} will be removed from Branch Tracker. The branch in Bitbucket is not affected.`}
          buttonLabel="Delete branch"
          successMessage={`Deleted ${dialog.branch.name}`}
          deleteItem={() => api.deleteBranch(dialog.branch.id)}
          onClose={closeDialog}
        />
      )}
      {dialog?.kind === "delete-repository" && branches && (
        <DeleteDialog
          title={`Delete ${repositoryLabel(dialog.repository)}?`}
          description={describeRepositoryDelete(dialog.repository, branches)}
          buttonLabel="Delete repository"
          successMessage={`Deleted ${repositoryLabel(dialog.repository)}`}
          deleteItem={() => api.deleteRepository(dialog.repository.id)}
          onDeleted={() => {
            // Don't keep filtering by a repository that is gone.
            if (filters.repositoryId === String(dialog.repository.id)) {
              setFilters({ ...filters, repositoryId: "all" })
            }
          }}
          onClose={closeDialog}
        />
      )}
    </>
  )
}

function describeRepositoryDelete(repository: Repository, branches: Branch[]) {
  const count = branches.filter(
    (branch) => branch.repository_id === repository.id
  ).length
  const what =
    count === 0
      ? "It has no branches."
      : `${countOf(count, "branch", "branches")} will be deleted with it.`
  return `${what} This can't be undone. Nothing changes in Bitbucket.`
}
