import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

type EmptyStateProps = { title: string; text: string; children?: ReactNode }

export function EmptyState({ title, text, children }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-6 py-16 text-center">
      <h2 className="font-semibold">{title}</h2>
      <p className="mb-3 max-w-sm text-sm text-muted-foreground">{text}</p>
      {children}
    </div>
  )
}

export function LoadingState() {
  return (
    <div role="status" className="flex flex-col gap-2">
      <span className="sr-only">Loading your branches</span>
      <Skeleton className="mb-2 h-8 w-72" />
      {[1, 2, 3, 4, 5].map((row) => (
        <Skeleton key={row} className="h-11 w-full" />
      ))}
    </div>
  )
}

type ErrorStateProps = { message: string; onRetry: () => void }

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-2 rounded-xl border border-destructive/40 px-6 py-16 text-center"
    >
      <h2 className="font-semibold">Your branches didn't load</h2>
      <p className="mb-3 max-w-sm text-sm text-muted-foreground">{message}</p>
      <Button variant="outline" onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}

// A short error shown inside a dialog.
export function FormError({ error }: { error: Error | null }) {
  if (!error) return null
  return (
    <p role="alert" className="text-sm text-destructive">
      {error.message}
    </p>
  )
}
