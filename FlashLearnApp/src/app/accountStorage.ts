// Local profile separation, not a security boundary or server authentication.
export const accountKey = (username: string, field: string) =>
  `flashcard_account:${encodeURIComponent(username.trim())}:${field}`

export function readStored<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key)
    return value === null ? fallback : JSON.parse(value)
  } catch {
    return fallback
  }
}

export function readText(key: string): string | null {
  try { return localStorage.getItem(key) } catch { return null }
}

export function removeStored(key: string) {
  try { localStorage.removeItem(key) } catch { /* Storage is unavailable. */ }
}

export function storedKeys(): string[] {
  try { return Object.keys(localStorage) } catch { return [] }
}

export function saveStored(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (error) {
    console.error("Could not save local flashcard data", error)
  }
}

// Only the session present before this update may claim the old shared data.
// Keep legacy keys as a backup; the marker prevents copying them to another user.
export function migrateLegacyData(username: string) {
  try {
    const marker = "flashcard_legacy_owner"
    const owner = localStorage.getItem(marker)
    if (owner && owner !== username) return
    localStorage.setItem(marker, username)
    for (const field of ["sets", "results", "dark_mode", "language"]) {
      const target = accountKey(username, field)
      const value = localStorage.getItem(`flashcard_${field}`)
      if (value !== null && localStorage.getItem(target) === null) {
        localStorage.setItem(target, value)
      }
    }
    localStorage.setItem("flashcard_legacy_migrated", "true")
  } catch (error) {
    console.error("Could not migrate local flashcard data", error)
  }
}
