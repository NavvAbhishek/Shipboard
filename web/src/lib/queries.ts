import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { api } from "./api"

// Loads all repositories and branches. Both pages use this.
export function useTrackerData() {
  const repositories = useQuery({
    queryKey: ["repositories"],
    queryFn: api.listRepositories,
  })
  const branches = useQuery({
    queryKey: ["branches"],
    queryFn: api.listBranches,
  })

  return {
    repositories: repositories.data,
    branches: branches.data,
    error: repositories.error ?? branches.error,
    isLoading: repositories.isLoading || branches.isLoading,
    reload: () => {
      repositories.refetch()
      branches.refetch()
    },
  }
}

// Runs one of the api functions that change data, then reloads the lists.
// Example: const rename = useApiMutation(api.renameRepository)
export function useApiMutation<TInput, TResult>(
  mutationFn: (input: TInput) => Promise<TResult>
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: TInput) => mutationFn(input),
    onSuccess: () => queryClient.invalidateQueries(),
  })
}
