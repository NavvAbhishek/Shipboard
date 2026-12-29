import type { BranchType } from "./types"

export type ParsedBranch = {
  name: string
  type: BranchType
  hasPrefix: boolean
  status: "new" | "exists" | "repeated" | "invalid"
}

// Turns pasted text (one branch per line) into a list we can preview.
export function parseBranches(
  text: string,
  existingNames: Set<string>
): ParsedBranch[] {
  const seen = new Set<string>()
  const result: ParsedBranch[] = []

  for (const line of text.split("\n")) {
    // "git branch" marks the current branch with "* ", so remove that.
    const name = line.trim().replace(/^\*\s+/, "")
    if (!name) continue

    let status: ParsedBranch["status"] = "new"
    if (/\s/.test(name)) status = "invalid"
    else if (existingNames.has(name)) status = "exists"
    else if (seen.has(name)) status = "repeated"
    seen.add(name)

    const isBugfix = name.toLowerCase().startsWith("bugfix/")
    const isFeature = name.toLowerCase().startsWith("feature/")
    result.push({
      name,
      type: isBugfix ? "bugfix" : "feature",
      hasPrefix: isBugfix || isFeature,
      status,
    })
  }
  return result
}
