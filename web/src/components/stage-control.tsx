import { cn } from "cn"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { useApiMutation } from "@/lib/queries"
import { STAGES, type Branch, type Stage } from "@/lib/types"

const BADGE_COLORS: Record<Stage, string> = {
  developing: "bg-developing/12 text-developing",
  production: "bg-production/12 text-production",
}

// The stage badge with an arrow on each side to move the branch back or forward.
export function StageControl({ branch }: { branch: Branch }) {
  const update = useApiMutation(api.updateBranch)
  const index = STAGES.findIndex((stage) => stage.value === branch.stage)
  const previous = STAGES[index - 1]
  const next = STAGES[index + 1]

  function moveTo(stage: (typeof STAGES)[number]) {
    if (update.isPending) return
    update.mutate(
      { id: branch.id, stage: stage.value },
      { onError: (error) => toast.error(error.message) }
    )
  }

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="icon-sm"
        disabled={!previous}
        onClick={() => moveTo(previous)}
        title={previous && `Move back to ${previous.label}`}
        aria-label={`Move ${branch.name} back${previous ? ` to ${previous.label}` : ""}`}
      >
        <ChevronLeftIcon />
      </Button>
      <Badge className={cn("w-24", BADGE_COLORS[branch.stage])}>
        {STAGES[index].label}
      </Badge>
      <Button
        variant="ghost"
        size="icon-sm"
        disabled={!next}
        onClick={() => moveTo(next)}
        title={next && `Move forward to ${next.label}`}
        aria-label={`Move ${branch.name} forward${next ? ` to ${next.label}` : ""}`}
      >
        <ChevronRightIcon />
      </Button>
    </div>
  )
}
