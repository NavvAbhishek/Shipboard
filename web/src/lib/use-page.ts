import { useSyncExternalStore } from "react"

export type Page = "branches" | "overview"

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange)
  return () => window.removeEventListener("hashchange", onChange)
}

// The page is in the address: "#overview" is the overview, anything else is
// the branches page. This keeps the back button and bookmarks working.
export function usePage(): Page {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  return hash === "#overview" ? "overview" : "branches"
}
