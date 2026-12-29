import { useLayoutEffect, useState } from "react"

type Theme = "light" | "dark"

export type ThemeProps = { theme: Theme; toggleTheme: () => void }

const systemDark = window.matchMedia("(prefers-color-scheme: dark)")

function savedTheme(): Theme | null {
  const saved = localStorage.getItem("theme")
  return saved === "light" || saved === "dark" ? saved : null
}

// Follows the Mac's light/dark setting until the user picks one with the toggle.
export function useTheme(): ThemeProps {
  const [theme, setTheme] = useState<Theme>(
    () => savedTheme() ?? (systemDark.matches ? "dark" : "light")
  )

  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark")
    document.documentElement.style.colorScheme = theme
  }, [theme])

  useLayoutEffect(() => {
    const followSystem = () => {
      if (!savedTheme()) setTheme(systemDark.matches ? "dark" : "light")
    }
    systemDark.addEventListener("change", followSystem)
    return () => systemDark.removeEventListener("change", followSystem)
  }, [])

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark"
    localStorage.setItem("theme", next)
    setTheme(next)
  }

  return { theme, toggleTheme }
}
