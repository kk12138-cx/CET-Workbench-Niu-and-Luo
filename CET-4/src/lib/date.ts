export const DAY_MS = 24 * 60 * 60 * 1000;

export const WEEKDAY_SHORT = ['日', '一', '二', '三', '四', '五', '六'];
export const WEEKDAY_LONG = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
export const WEEKDAY_EN = [
  'SUNDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
];
export const MONTH_EN = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
];

export function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** Local calendar day, formatted as YYYY-MM-DD. */
export function toDateKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function fromDateKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, amount: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

export function addDaysToKey(key: string, amount: number): string {
  return toDateKey(addDays(fromDateKey(key), amount));
}

function utcDayNumber(key: string): number {
  const [year, month, day] = key.split('-').map(Number);
  return Date.UTC(year, (month || 1) - 1, day || 1) / DAY_MS;
}

/** Calendar-day difference: positive when `to` is after `from`. */
export function daysBetweenKeys(from: string, to: string): number {
  return Math.round(utcDayNumber(to) - utcDayNumber(from));
}

export function formatDateCN(date: Date): string {
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

export function formatTopbarDate(date: Date): string {
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 · ${WEEKDAY_LONG[date.getDay()]}`;
}

export function formatEnglishDay(date: Date): string {
  return `${WEEKDAY_EN[date.getDay()]} · ${MONTH_EN[date.getMonth()]} ${date.getDate()}`;
}

export function formatClock(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${pad2(minutes)}:${pad2(seconds)}`;
}

export function getGreeting(hour: number): string {
  if (hour < 5) return '夜深了';
  if (hour < 11) return '早上好';
  if (hour < 14) return '中午好';
  if (hour < 18) return '下午好';
  return '晚上好';
}

export function getDayOfYear(date: Date): number {
  const start = Date.UTC(date.getFullYear(), 0, 1);
  const current = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.floor((current - start) / DAY_MS) + 1;
}

export function getDaysUntil(targetDate: string, now: Date = new Date()): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) return 0;
  return daysBetweenKeys(toDateKey(now), targetDate);
}

/**
 * A sensible default target: the next June 12 or December 12, which are
 * typical CET-4 exam windows. The learner can always adjust it in settings.
 */
export function getDefaultTargetDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const today = toDateKey(now);
  const candidates = [
    `${year}-06-12`,
    `${year}-12-12`,
    `${year + 1}-06-12`,
  ];
  return candidates.find((candidate) => candidate >= today) ?? `${year + 1}-06-12`;
}

export function formatTargetDate(targetDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) return targetDate;
  const date = fromDateKey(targetDate);
  return formatDateCN(date);
}

/** "今天" / "昨天" / "前天" / "12月9日" */
export function relativeDayLabel(dateKey: string, today: string): string {
  const diff = daysBetweenKeys(dateKey, today);
  if (diff === 0) return '今天';
  if (diff === 1) return '昨天';
  if (diff === 2) return '前天';
  const date = fromDateKey(dateKey);
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

export function formatActivityTime(iso: string, today: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const key = toDateKey(date);
  const label = relativeDayLabel(key, today);
  if (label === '今天' || label === '昨天' || label === '前天') {
    return `${label} ${formatClock(date)}`;
  }
  return `${label} ${formatClock(date)}`;
}

export function formatExamDays(days: number): {
  value: string;
  caption: string;
} {
  if (days < 0) return { value: '—', caption: '目标日已过，点击调整' };
  if (days === 0) return { value: '0', caption: '今天就是目标考试日' };
  return { value: String(days), caption: '距离目标考试日' };
}
