export type Stage = "developing" | "production"

export type Repository = {
  id: number
  name: string
  nickname: string // optional short name, "" if not set
  created_at: string
}

export type RepositoryInput = Pick<Repository, "name" | "nickname">

export type Branch = {
  id: number
  repository_id: number
  name: string
  stage: Stage
  date: string // "2026-01-31", or "" if not set
  notes: string
  created_at: string
  updated_at: string
}

export type BranchInput = Pick<
  Branch,
  "repository_id" | "name" | "stage" | "date" | "notes"
>

export type BulkInput = {
  repository_id: number
  stage: Stage
  branches: { name: string }[]
}

export type BulkResult = { added: string[]; skipped: string[] }

// The stages in the order a branch moves through them.
export const STAGES: { value: Stage; label: string; meaning: string }[] = [
  { value: "developing", label: "Developing", meaning: "Not merged yet" },
  {
    value: "production",
    label: "Production",
    meaning: "Merged into production",
  },
]
