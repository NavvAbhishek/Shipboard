import { useState, type FormEvent } from "react"
import { toast } from "sonner"

import { OptionSelect } from "@/components/option-select"
import { FormError } from "@/components/states"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { api } from "@/lib/api"
import { repositoryLabel } from "@/lib/format"
import { useApiMutation } from "@/lib/queries"
import {
  STAGES,
  TYPES,
  type Branch,
  type BranchInput,
  type Repository,
} from "@/lib/types"

type Props = {
  branch?: Branch // set when editing, empty when adding
  repositoryId?: number // the repository to preselect when adding
  repositories: Repository[]
  onClose: () => void
}

export function BranchDialog({
  branch,
  repositoryId,
  repositories,
  onClose,
}: Props) {
  const [form, setForm] = useState<BranchInput>({
    // With only one repository there is nothing to choose, so preselect it.
    repository_id:
      branch?.repository_id ??
      repositoryId ??
      (repositories.length === 1 ? repositories[0].id : 0),
    name: branch?.name ?? "",
    type: branch?.type ?? "feature",
    stage: branch?.stage ?? "developing",
    notes: branch?.notes ?? "",
  })
  const save = useApiMutation((input: BranchInput) =>
    branch
      ? api.updateBranch({ id: branch.id, ...input })
      : api.createBranch(input)
  )

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    save.mutate(form, {
      onSuccess: (saved) => {
        toast.success(branch ? `Saved ${saved.name}` : `Added ${saved.name}`)
        onClose()
      },
    })
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md" aria-describedby={undefined}>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{branch ? "Edit branch" : "Add branch"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="branch-name">Branch name</Label>
            <Input
              id="branch-name"
              className="font-mono"
              placeholder="feature/login-page"
              value={form.name}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
              autoComplete="off"
              spellCheck={false}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="branch-repository">Repository</Label>
            <OptionSelect
              id="branch-repository"
              className="w-full"
              placeholder="Choose a repository"
              value={form.repository_id ? String(form.repository_id) : ""}
              onChange={(id) => setForm({ ...form, repository_id: Number(id) })}
              options={repositories.map((r) => ({
                value: String(r.id),
                label: repositoryLabel(r),
              }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="branch-type">Type</Label>
              <OptionSelect
                id="branch-type"
                className="w-full"
                value={form.type}
                onChange={(type) => setForm({ ...form, type })}
                options={TYPES}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="branch-stage">Stage</Label>
              <OptionSelect
                id="branch-stage"
                className="w-full"
                value={form.stage}
                onChange={(stage) => setForm({ ...form, stage })}
                options={STAGES}
              />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="branch-notes">Notes (optional)</Label>
            <Textarea
              id="branch-notes"
              className="max-h-48"
              value={form.notes}
              onChange={(event) =>
                setForm({ ...form, notes: event.target.value })
              }
            />
          </div>
          <FormError error={save.error} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                !form.name.trim() || !form.repository_id || save.isPending
              }
            >
              {branch ? "Save changes" : "Add branch"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
