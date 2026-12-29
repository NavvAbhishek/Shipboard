import { useState, type FormEvent } from "react"
import { toast } from "sonner"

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
import { api } from "@/lib/api"
import { repositoryLabel } from "@/lib/format"
import { useApiMutation } from "@/lib/queries"
import type { Repository, RepositoryInput } from "@/lib/types"

type Props = {
  repository?: Repository // set when editing, empty when adding
  onClose: () => void
}

export function RepositoryDialog({ repository, onClose }: Props) {
  const [name, setName] = useState(repository?.name ?? "")
  const [nickname, setNickname] = useState(repository?.nickname ?? "")
  const save = useApiMutation((input: RepositoryInput) =>
    repository
      ? api.updateRepository({ id: repository.id, ...input })
      : api.createRepository(input)
  )

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const input = { name, nickname }
    save.mutate(input, {
      onSuccess: (saved) => {
        const label = repositoryLabel(saved)
        toast.success(repository ? `Saved ${label}` : `Added ${label}`)
        onClose()
      },
    })
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent aria-describedby={undefined}>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>
              {repository ? "Edit repository" : "Add repository"}
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="repository-name">Name</Label>
            <Input
              id="repository-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="off"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="repository-nickname">Nickname (optional)</Label>
            <Input
              id="repository-nickname"
              aria-describedby="repository-nickname-help"
              value={nickname}
              onChange={(event) => setNickname(event.target.value)}
              autoComplete="off"
            />
            <p
              id="repository-nickname-help"
              className="text-sm text-muted-foreground"
            >
              A short name to show instead, such as Devicehub.
            </p>
          </div>
          <FormError error={save.error} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!name.trim() || save.isPending}>
              {repository ? "Save changes" : "Add repository"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
