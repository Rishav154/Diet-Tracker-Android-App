/**
 * Formats a number with commas as thousands separators.
 * @param {number} num
 * @returns {string}
 */
export function formatNumber(num) {
  return num.toLocaleString('en-US');
}

/**
 * Returns today's date formatted as a readable string.
 * @returns {string}
 */
export function getTodayFormatted() {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Calculates remaining calories for the day.
 * @param {number} goal
 * @param {number} consumed
 * @param {number} burned
 * @returns {number}
 */
export function getRemainingCalories(goal, consumed, burned) {
  return goal - consumed + burned;
}

/**
 * Returns progress percentage clamped between 0–100.
 * @param {number} consumed
 * @param {number} goal
 * @returns {number}
 */
export function getCalorieProgress(consumed, goal) {
  if (!goal) return 0;
  return Math.min(Math.round((consumed / goal) * 100), 100);
}
