import { Toaster } from "@/components/ui/sonner"
import { usePage } from "@/lib/use-page"
import { useTheme } from "@/lib/use-theme"
import { BranchesPage } from "@/pages/branches-page"
import { OverviewPage } from "@/pages/overview-page"

export default function App() {
  const page = usePage()
  const themeProps = useTheme()

  return (
    <>
      <div className="mx-auto flex min-h-svh max-w-6xl flex-col gap-6 px-4 py-6 sm:px-8 sm:py-8">
        {page === "overview" ? (
          <OverviewPage {...themeProps} />
        ) : (
          <BranchesPage {...themeProps} />
        )}
      </div>
      <Toaster theme={themeProps.theme} position="top-center" duration={3000} />
    </>
  )
}
