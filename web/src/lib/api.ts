import type {
  Branch,
  BranchInput,
  BulkInput,
  BulkResult,
  Repository,
  RepositoryInput,
} from "./types"

// Sends a request to the Go server and returns its JSON answer.
// If something goes wrong it throws an Error with a message we can show.
async function request<T>(
  method: string,
  path: string,
  body?: unknown
): Promise<T> {
  const response = await fetch("/api" + path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => null)

  if (response?.status === 204) return undefined as T

  // The answer is not JSON when the Go server is not running.
  const data = await response?.json().catch(() => null)
  if (!response || !data) {
    throw new Error(
      "Can't reach the API server. Refresh the page. On your Mac, also check that npm run dev is still running."
    )
  }
  if (!response.ok) throw new Error(data.error)
  return data
}

export const api = {
  listRepositories: () => request<Repository[]>("GET", "/repositories"),
  createRepository: (input: RepositoryInput) =>
    request<Repository>("POST", "/repositories", input),
  updateRepository: ({ id, ...input }: { id: number } & RepositoryInput) =>
    request<Repository>("PATCH", `/repositories/${id}`, input),
  deleteRepository: (id: number) =>
    request<void>("DELETE", `/repositories/${id}`),

  listBranches: () => request<Branch[]>("GET", "/branches"),
  createBranch: (input: BranchInput) =>
    request<Branch>("POST", "/branches", input),
  updateBranch: ({ id, ...changes }: { id: number } & Partial<BranchInput>) =>
    request<Branch>("PATCH", `/branches/${id}`, changes),
  deleteBranch: (id: number) => request<void>("DELETE", `/branches/${id}`),
  bulkAddBranches: (input: BulkInput) =>
    request<BulkResult>("POST", "/branches/bulk", input),
}
