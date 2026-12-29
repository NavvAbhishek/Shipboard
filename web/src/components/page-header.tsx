import type { ReactNode } from "react"
import { cn } from "cn"
import { MoonIcon, SunIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { Page } from "@/lib/use-page"
import type { ThemeProps } from "@/lib/use-theme"

const PAGES: { value: Page; label: string }[] = [
  { value: "branches", label: "Branches" },
  { value: "overview", label: "Overview" },
]

type Props = ThemeProps & {
  page: Page
  children?: ReactNode // the page's own buttons
}

export function PageHeader({ page, theme, toggleTheme, children }: Props) {
  return (
    <header className="flex flex-wrap items-center gap-2">
      <h1 className="mr-2 text-xl font-semibold tracking-tight">
        Branch Tracker
      </h1>
      <nav aria-label="Pages" className="mr-auto flex gap-1">
        {PAGES.map(({ value, label }) => (
          <Button
            key={value}
            asChild
            variant={page === value ? "secondary" : "ghost"}
            className={cn(page !== value && "text-muted-foreground")}
          >
            <a
              href={`#${value}`}
              aria-current={page === value ? "page" : undefined}
            >
              {label}
            </a>
          </Button>
        ))}
      </nav>
      {children}
      <Button
        variant="ghost"
        size="icon"
        onClick={toggleTheme}
        aria-label={
          theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
        }
      >
        {theme === "dark" ? <SunIcon /> : <MoonIcon />}
      </Button>
    </header>
  )
}
