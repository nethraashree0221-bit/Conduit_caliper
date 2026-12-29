const STORAGE_KEY = "conduit_caliper_progress_v1";

/**
 * Load saved game progress from localStorage.
 * @returns {{ unlockedIds: string[], bestScores: Record<string, number> }}
 */
export function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { unlockedIds: ["caliper-training"], bestScores: {} };
    }
    const parsed = JSON.parse(raw);
    return {
      unlockedIds: Array.isArray(parsed.unlockedIds)
        ? parsed.unlockedIds
        : ["caliper-training"],
      bestScores: parsed.bestScores && typeof parsed.bestScores === "object"
        ? parsed.bestScores
        : {},
    };
  } catch {
    return { unlockedIds: ["caliper-training"], bestScores: {} };
  }
}

/**
 * Save game progress to localStorage.
 * @param {{ unlockedIds: string[], bestScores: Record<string, number> }} progress
 */
export function saveProgress(progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}
