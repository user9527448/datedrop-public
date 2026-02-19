export function formatDate(dateString?: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTime(dateString?: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getNextMatchDate(): Date {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const hours = now.getHours();
  
  const daysUntilTuesday = (2 - dayOfWeek + 7) % 7;
  const daysToAdd = daysUntilTuesday === 0 && hours >= 21 ? 7 : daysUntilTuesday;
  
  const nextTuesday = new Date(now);
  nextTuesday.setDate(now.getDate() + daysToAdd);
  nextTuesday.setHours(21, 0, 0, 0);
  
  return nextTuesday;
}

export function formatNextMatchDate(): string {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const hours = now.getHours();
  const isTuesdayBefore21 = dayOfWeek === 2 && hours < 21;
  
  if (isTuesdayBefore21) {
    return '今天 21:00';
  }
  
  const nextMatch = getNextMatchDate();
  return formatDate(nextMatch.toISOString());
}
