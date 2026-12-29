import { useState, type FormEvent } from "react"
import { cn } from "cn"

import { OptionSelect } from "@/components/option-select"
import { FormError } from "@/components/states"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { api } from "@/lib/api"
import { countOf, repositoryLabel } from "@/lib/format"
import { parseBranches, type ParsedBranch } from "@/lib/parse-branches"
import { useApiMutation } from "@/lib/queries"
import {
  STAGES,
  TYPES,
  type Branch,
  type BranchType,
  type BulkResult,
  type Repository,
  type Stage,
} from "@/lib/types"

type Props = {
  repositoryId?: number
  repositories: Repository[]
  branches: Branch[]
  onClose: () => void
}

export function BulkAddDialog({
  repositoryId,
  repositories,
  branches,
  onClose,
}: Props) {
  const [repoId, setRepoId] = useState(
    repositoryId ?? (repositories.length === 1 ? repositories[0].id : 0)
  )
  const [stage, setStage] = useState<Stage>("developing")
  const [text, setText] = useState("")
  // Types the user changed by hand, by branch name.
  const [changedTypes, setChangedTypes] = useState<Record<string, BranchType>>(
    {}
  )
  const bulkAdd = useApiMutation(api.bulkAddBranches)

  const existingNames = new Set(
    branches.filter((b) => b.repository_id === repoId).map((b) => b.name)
  )
  const rows = parseBranches(text, existingNames).map((row) => ({
    ...row,
    type: changedTypes[row.name] ?? row.type,
    needsCheck: !row.hasPrefix && !changedTypes[row.name],
  }))
  const newCount = rows.filter((row) => row.status === "new").length
  const hasInvalid = rows.some((row) => row.status === "invalid")

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    bulkAdd.mutate({
      repository_id: repoId,
      stage,
      branches: rows.map(({ name, type }) => ({ name, type })),
    })
  }

  if (bulkAdd.isSuccess) {
    return <BulkAddResult result={bulkAdd.data} onClose={onClose} />
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-2xl">
        <form onSubmit={handleSubmit} className="grid min-w-0 gap-4">
          <DialogHeader>
            <DialogTitle>Bulk add branches</DialogTitle>
            <DialogDescription>
              Paste branch names, one per line. The type comes from the feature/
              or bugfix/ prefix.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="bulk-repository">Repository</Label>
              <OptionSelect
                id="bulk-repository"
                className="w-full"
                placeholder="Choose a repository"
                value={repoId ? String(repoId) : ""}
                onChange={(id) => setRepoId(Number(id))}
                options={repositories.map((r) => ({
                  value: String(r.id),
                  label: repositoryLabel(r),
                }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="bulk-stage">Stage for all of them</Label>
              <OptionSelect
                id="bulk-stage"
                className="w-full"
                value={stage}
                onChange={setStage}
                options={STAGES}
              />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="bulk-names">Branch names</Label>
            <Textarea
              id="bulk-names"
              className="field-sizing-fixed h-32 font-mono"
              placeholder={"feature/login-page\nbugfix/date-format"}
              value={text}
              onChange={(event) => setText(event.target.value)}
              spellCheck={false}
            />
          </div>

          {rows.length > 0 && (
            <ul
              aria-label="Preview"
              className="max-h-64 divide-y overflow-y-auto rounded-lg border"
            >
              {rows.map((row, index) => (
                <li
                  key={index}
                  className={cn(
                    "flex items-center gap-3 py-1.5 pr-1.5 pl-3",
                    row.status === "new" && row.needsCheck && "bg-developing/10"
                  )}
                >
                  <span
                    className={cn(
                      "min-w-0 flex-1 font-mono text-[0.8rem] break-all",
                      row.status !== "new" && "text-muted-foreground"
                    )}
                  >
                    {row.name}
                  </span>
                  {row.status === "new" ? (
                    <>
                      {row.needsCheck && (
                        <span className="text-developing">
                          No prefix, check type
                        </span>
                      )}
                      <TypeButtons
                        name={row.name}
                        type={row.type}
                        onChange={(type) =>
                          setChangedTypes({ ...changedTypes, [row.name]: type })
                        }
                      />
                    </>
                  ) : (
                    <RowMessage status={row.status} />
                  )}
                </li>
              ))}
            </ul>
          )}

          {hasInvalid && (
            <p role="status" className="text-sm text-destructive">
              Branch names can't contain spaces. Fix the marked lines to
              continue.
            </p>
          )}
          <FormError error={bulkAdd.error} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                !repoId || newCount === 0 || hasInvalid || bulkAdd.isPending
              }
            >
              {newCount > 0
                ? `Add ${countOf(newCount, "branch", "branches")}`
                : "Add branches"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function RowMessage({ status }: { status: ParsedBranch["status"] }) {
  if (status === "invalid") {
    return <span className="py-1 pr-1.5 text-destructive">Contains spaces</span>
  }
  return (
    <span className="py-1 pr-1.5 text-muted-foreground">
      {status === "exists" ? "Already added, will skip" : "Repeated, will skip"}
    </span>
  )
}

type TypeButtonsProps = {
  name: string
  type: BranchType
  onChange: (type: BranchType) => void
}

function TypeButtons({ name, type, onChange }: TypeButtonsProps) {
  return (
    <div role="group" aria-label={`Type of ${name}`} className="flex gap-0.5">
      {TYPES.map((option) => (
        <Button
          key={option.value}
          type="button"
          size="sm"
          variant={type === option.value ? "secondary" : "ghost"}
          className={cn(type !== option.value && "text-muted-foreground")}
          aria-pressed={type === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </Button>
      ))}
    </div>
  )
}

type BulkAddResultProps = { result: BulkResult; onClose: () => void }

function BulkAddResult({ result, onClose }: BulkAddResultProps) {
  const { added, skipped } = result
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            Added {countOf(added.length, "branch", "branches")}
          </DialogTitle>
          <DialogDescription>
            {skipped.length === 0
              ? "Nothing was skipped."
              : `Skipped ${countOf(skipped.length, "duplicate", "duplicates")}, already in this repository or repeated in your list:`}
          </DialogDescription>
        </DialogHeader>
        {skipped.length > 0 && (
          <ul
            aria-label="Skipped branches"
            className="max-h-64 divide-y overflow-y-auto rounded-lg border"
          >
            {skipped.map((name, index) => (
              <li
                key={index}
                className="px-3 py-1.5 font-mono text-[0.8rem] break-all"
              >
                {name}
              </li>
            ))}
          </ul>
        )}
        <DialogFooter>
          <Button onClick={onClose}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
