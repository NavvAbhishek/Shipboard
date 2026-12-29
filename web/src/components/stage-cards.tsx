import { cn } from "cn"

import { Skeleton } from "@/components/ui/skeleton"
import { STAGES, type Branch, type Stage } from "@/lib/types"

const NUMBER_COLORS: Record<Stage, string> = {
  developing: "text-developing",
  production: "text-production",
}

const SELECTED_COLORS: Record<Stage, string> = {
  developing: "border-developing bg-developing/10",
  production: "border-production bg-production/10",
}

type Props = {
  branches: Branch[] | undefined // undefined until loaded
  isLoading: boolean
  selected: Stage | "all"
  onSelect: (stage: Stage | "all") => void
}

// The two cards at the top. Clicking the selected card again shows all stages.
export function StageCards({ branches, isLoading, selected, onSelect }: Props) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:gap-4">
      {STAGES.map((stage) => {
        const isSelected = selected === stage.value
        return (
          <button
            key={stage.value}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelect(isSelected ? "all" : stage.value)}
            className={cn(
              "flex flex-col items-start gap-1 rounded-xl border bg-card p-3 text-left transition-colors outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 sm:p-4",
              isSelected && SELECTED_COLORS[stage.value]
            )}
          >
            <span className="text-sm font-medium">{stage.label}</span>
            {isLoading ? (
              <Skeleton className="my-0.5 h-8 w-10" />
            ) : (
              <span
                className={cn(
                  "text-3xl font-semibold tabular-nums",
                  NUMBER_COLORS[stage.value]
                )}
              >
                {branches
                  ? branches.filter((b) => b.stage === stage.value).length
                  : "–"}
              </span>
            )}
            <span className="hidden text-sm text-muted-foreground sm:block">
              {stage.meaning}
            </span>
          </button>
        )
      })}
    </div>
  )
}
