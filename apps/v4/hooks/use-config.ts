import * as React from "react"
import { useAtom } from "jotai"
import { atomWithStorage } from "jotai/utils"

export const PACKAGE_MANAGERS = ["pnpm", "npm", "yarn", "bun"] as const

export type PackageManager = (typeof PACKAGE_MANAGERS)[number]

type Config = {
  style: "new-york-v4"
  packageManager: PackageManager
  installationType: "cli" | "manual"
}

const configAtom = atomWithStorage<Config>("config", {
  style: "new-york-v4",
  packageManager: "pnpm",
  installationType: "cli",
})

export function useConfig() {
  return useAtom(configAtom)
}

function isPackageManager(value: unknown): value is PackageManager {
  return PACKAGE_MANAGERS.includes(value as PackageManager)
}

// Reads the package manager the blocking script in app/layout.tsx stamped on
// <html> before first paint. This is the same value the CSS in globals.css
// uses to decide which command is visible, so reading it (e.g. on copy)
// always matches what's on screen — even before the jotai atom has synced
// from localStorage after hydration.
export function getDisplayedPackageManager(): PackageManager {
  if (typeof document === "undefined") {
    return "pnpm"
  }

  const value = document.documentElement.dataset.packageManager
  return isPackageManager(value) ? value : "pnpm"
}

export function usePackageManager() {
  const [config, setConfig] = useAtom(configAtom)
  const packageManager = config.packageManager || "pnpm"

  // Mirror the atom to <html data-package-manager>. This covers the
  // post-hydration localStorage sync and cross-tab storage events that
  // atomWithStorage subscribes to. The first run is skipped: at mount the
  // atom may still hold the default while the blocking script in
  // app/layout.tsx has already stamped the stored value from the same
  // localStorage key — never overwrite it with a stale default.
  const isFirstRender = React.useRef(true)
  React.useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }

    document.documentElement.dataset.packageManager = packageManager
  }, [packageManager])

  const setPackageManager = React.useCallback(
    (value: PackageManager) => {
      // The html attribute is the source of truth for what's visible.
      // Write it synchronously so CSS switches before the next paint.
      document.documentElement.dataset.packageManager = value
      setConfig((prev) => ({ ...prev, packageManager: value }))
    },
    [setConfig]
  )

  return [packageManager, setPackageManager] as const
}
