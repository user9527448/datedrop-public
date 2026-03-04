/**
 * Date utility functions for DateDrop matching system
 * Matching is fixed at every Tuesday 21:00
 */

/**
 * Get the next Tuesday at 21:00
 * ALWAYS returns next week's Tuesday (not today)
 * This ensures users always have a valid opt-in period
 */
export function getNextTuesday21(): Date {
  const now = new Date();
  const dayOfWeek = now.getDay(); // 0 = Sunday, 1 = Monday, 2 = Tuesday
  
  // Always get next Tuesday (add 7 days if today is Tuesday)
  let daysUntilTuesday = (2 - dayOfWeek + 7) % 7;
  if (daysUntilTuesday <= 0) {
    daysUntilTuesday = 7; // Force next week
  }
  
  const nextTuesday = new Date(now);
  nextTuesday.setDate(now.getDate() + daysUntilTuesday);
  nextTuesday.setHours(21, 0, 0, 0);
  
  return nextTuesday;
}

/**
 * Get the opt-in deadline (2 days before match date at 21:00)
 */
export function getOptInDeadline(matchDate: Date): Date {
  const deadline = new Date(matchDate);
  deadline.setDate(deadline.getDate() - 2);
  deadline.setHours(21, 0, 0, 0);
  return deadline;
}

/**
 * Check if current time is before the opt-in deadline
 */
export function isBeforeOptInDeadline(deadline: Date): boolean {
  return new Date() < deadline;
}

/**
 * Format date for display
 */
export function formatDateTime(date: Date): string {
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Get the current matching cycle info (for display)
 */
export function getCurrentCycleInfo(): {
  nextMatchDate: Date;
  optInDeadline: Date;
  daysUntilMatch: number;
  hoursUntilDeadline: number;
} {
  const nextMatchDate = getNextTuesday21();
  const optInDeadline = getOptInDeadline(nextMatchDate);
  
  const now = new Date();
  const msUntilMatch = nextMatchDate.getTime() - now.getTime();
  const daysUntilMatch = Math.floor(msUntilMatch / (1000 * 60 * 60 * 24));
  
  const msUntilDeadline = optInDeadline.getTime() - now.getTime();
  const hoursUntilDeadline = Math.floor(msUntilDeadline / (1000 * 60 * 60));
  
  return {
    nextMatchDate,
    optInDeadline,
    daysUntilMatch,
    hoursUntilDeadline,
  };
}
