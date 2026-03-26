import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_PREFIX = '@diet:';

// Legacy keys for migration
const LEGACY_DAILY_KEY = '@diet_tracker:daily:';
const LEGACY_COMPLETION_KEY = '@diet_tracker:completion:';

// ── Date Utilities ────────────────────────────────────────────────────────────

export function getTodayKey() {
  return formatDateKey(new Date());
}

export function formatDateKey(date) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getLastNDateKeys(n) {
  const keys = [];
  for (let i = 0; i < n; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    keys.push(formatDateKey(d));
  }
  return keys;
}

// ── Progress Calculation ──────────────────────────────────────────────────────

/**
 * Calculates weighted completion percentage.
 * Each item contributes equally (1/N) to total progress.
 * @param {Object} counts - { "Whole Eggs": 4, "Rice": 200, ... }
 * @param {Array} foodItems - FOOD_ITEMS array with { name, target }
 * @returns {number} 0-100 (rounded)
 */
export function calculateCompletion(counts, foodItems) {
  if (!foodItems || foodItems.length === 0) return 0;
  const progress = foodItems.reduce((sum, item) => {
    const consumed = counts[item.name] || 0;
    return sum + Math.min(consumed / item.target, 1);
  }, 0) / foodItems.length;
  return Math.round(progress * 100);
}

// ── Unified Daily Storage ─────────────────────────────────────────────────────

/**
 * Saves daily data in compact format.
 * Format: { items: { "Whole Eggs": 4, ... }, completion: 72 }
 */
export async function saveDailyData(date, items, completion) {
  try {
    const data = { items, completion };
    await AsyncStorage.setItem(STORAGE_PREFIX + date, JSON.stringify(data));
  } catch (e) {
    console.error('[saveDailyData] Failed:', e);
  }
}

/**
 * Loads daily data for a given date.
 * @returns {{ items: Object, completion: number }}
 */
export async function getDailyData(date) {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_PREFIX + date);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        items: parsed.items || {},
        completion: parsed.completion || 0,
      };
    }

    // Fallback: try legacy keys for migration
    const [legacyItems, legacyCompletion] = await Promise.all([
      AsyncStorage.getItem(LEGACY_DAILY_KEY + date),
      AsyncStorage.getItem(LEGACY_COMPLETION_KEY + date),
    ]);

    if (legacyItems || legacyCompletion) {
      const items = legacyItems ? JSON.parse(legacyItems) : {};
      const completion = legacyCompletion ? Number(legacyCompletion) : 0;
      // Migrate to new format
      await saveDailyData(date, items, completion);
      // Clean up legacy keys
      await AsyncStorage.multiRemove([
        LEGACY_DAILY_KEY + date,
        LEGACY_COMPLETION_KEY + date,
      ]);
      return { items, completion };
    }

    return { items: {}, completion: 0 };
  } catch (e) {
    console.error('[getDailyData] Failed:', e);
    return { items: {}, completion: 0 };
  }
}

/**
 * Batch-read completion percentages for multiple dates.
 * Uses multiGet for efficiency (1 call instead of N).
 * @param {string[]} dateKeys 
 * @returns {Promise<Object>} { "2026-03-20": 72, "2026-03-21": 100, ... }
 */
export async function getCompletionBatch(dateKeys) {
  try {
    const storageKeys = dateKeys.map(d => STORAGE_PREFIX + d);
    const pairs = await AsyncStorage.multiGet(storageKeys);
    const result = {};

    // First pass: read new-format keys
    const missingDates = [];
    dateKeys.forEach((dateKey, i) => {
      const raw = pairs[i][1];
      if (raw) {
        try {
          result[dateKey] = JSON.parse(raw).completion || 0;
        } catch {
          result[dateKey] = 0;
        }
      } else {
        missingDates.push(dateKey);
        result[dateKey] = 0;
      }
    });

    // Second pass: check legacy keys for any missing dates
    if (missingDates.length > 0) {
      const legacyKeys = missingDates.map(d => LEGACY_COMPLETION_KEY + d);
      const legacyPairs = await AsyncStorage.multiGet(legacyKeys);
      legacyPairs.forEach((pair, i) => {
        if (pair[1]) {
          result[missingDates[i]] = Number(pair[1]) || 0;
        }
      });
    }

    return result;
  } catch (e) {
    console.error('[getCompletionBatch] Failed:', e);
    const result = {};
    dateKeys.forEach(d => { result[d] = 0; });
    return result;
  }
}

// ── Weekly Consistency ────────────────────────────────────────────────────────

export async function getWeeklyConsistency() {
  try {
    const last7 = getLastNDateKeys(7);
    const batch = await getCompletionBatch(last7);
    const total = last7.reduce((sum, d) => sum + (batch[d] || 0), 0);
    return Math.round(total / 7);
  } catch (e) {
    console.error('[getWeeklyConsistency] Failed:', e);
    return 0;
  }
}

// ── Streak System ─────────────────────────────────────────────────────────────

export async function getCurrentStreak() {
  try {
    // Read up to 90 days of completions in one batch
    const days = getLastNDateKeys(90);
    const batch = await getCompletionBatch(days);

    let streak = 0;
    for (let i = 0; i < days.length; i++) {
      const percent = batch[days[i]] || 0;
      if (percent >= 80) {
        streak++;
      } else {
        // If today (i=0) and not yet 80%, don't break streak
        if (i > 0) break;
      }
    }
    return streak;
  } catch (e) {
    console.error('[getCurrentStreak] Failed:', e);
    return 0;
  }
}

// ── Cleanup ───────────────────────────────────────────────────────────────────

/**
 * Removes data older than maxDays.
 * Keeps 150 days of completion data for heatmap, cleans everything else.
 */
export async function cleanupOldData(maxDays = 150) {
  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - maxDays);
    const cutoffKey = formatDateKey(cutoff);

    const keysToRemove = allKeys.filter(key => {
      // Match new format keys
      if (key.startsWith(STORAGE_PREFIX)) {
        const dateStr = key.replace(STORAGE_PREFIX, '');
        return dateStr < cutoffKey;
      }
      // Match legacy keys
      if (key.startsWith(LEGACY_DAILY_KEY)) {
        const dateStr = key.replace(LEGACY_DAILY_KEY, '');
        return dateStr < cutoffKey;
      }
      if (key.startsWith(LEGACY_COMPLETION_KEY)) {
        const dateStr = key.replace(LEGACY_COMPLETION_KEY, '');
        return dateStr < cutoffKey;
      }
      return false;
    });

    if (keysToRemove.length > 0) {
      await AsyncStorage.multiRemove(keysToRemove);
    }
  } catch (e) {
    console.error('[cleanupOldData] Failed:', e);
  }
}
