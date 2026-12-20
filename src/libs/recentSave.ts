const STORAGE_KEY = 'burgertime:lastSavedAt';

/** Allows for the phone's and server's clocks disagreeing a little. */
export const CLOCK_MARGIN_MS = 60_000;

/** Remembers, in this browser, that a review was just added or edited. */
export function markReviewSaved(): void {
  try {
    localStorage.setItem(STORAGE_KEY, String(Date.now()));
  } catch {
    // Storage unavailable: the home page catches up within a few minutes.
  }
}

/** Whether a page built at `builtAt` could be missing this browser's last save. */
export function mayMissRecentSave(builtAt: number): boolean {
  try {
    const savedAt = Number(localStorage.getItem(STORAGE_KEY));
    return savedAt > 0 && builtAt < savedAt + CLOCK_MARGIN_MS;
  } catch {
    return false;
  }
}
