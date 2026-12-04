import { APP_TIMEZONE } from "./constants";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * DAY);
}

export function addHours(date: Date, hours: number) {
  return new Date(date.getTime() + hours * HOUR);
}

export type Countdown = { label: string; past: boolean; urgent: boolean; msLeft: number };

/** Compact mono countdown: "3d 04h", "5h 12m", "14m". `urgent` = under 48h. */
export function countdown(target: Date | string, now: number = Date.now()): Countdown {
  const ms = new Date(target).getTime() - now;
  if (ms <= 0) return { label: "Ended", past: true, urgent: false, msLeft: ms };
  const d = Math.floor(ms / DAY);
  const h = Math.floor((ms % DAY) / HOUR);
  const m = Math.floor((ms % HOUR) / MINUTE);
  const pad = (n: number) => String(n).padStart(2, "0");
  let label: string;
  if (d > 0) label = `${d}d ${pad(h)}h`;
  else if (h > 0) label = `${h}h ${pad(m)}m`;
  else label = `${Math.max(m, 1)}m`;
  return { label, past: false, urgent: ms < 2 * DAY, msLeft: ms };
}

export function relativeTime(date: Date | string, now: number = Date.now()) {
  const diff = now - new Date(date).getTime();
  const abs = Math.abs(diff);
  const suffix = diff >= 0 ? "ago" : "from now";
  if (abs < MINUTE) return diff >= 0 ? "just now" : "in a moment";
  if (abs < HOUR) return `${Math.round(abs / MINUTE)}m ${suffix}`;
  if (abs < DAY) return `${Math.round(abs / HOUR)}h ${suffix}`;
  if (abs < 30 * DAY) return `${Math.round(abs / DAY)}d ${suffix}`;
  return formatDate(date);
}

export function formatDate(date: Date | string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: APP_TIMEZONE,
  }).format(new Date(date));
}

export function formatDateTime(date: Date | string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: APP_TIMEZONE,
  }).format(new Date(date));
}

export function formatTime(date: Date | string) {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: APP_TIMEZONE,
  }).format(new Date(date));
}

/** YYYY-MM-DD in the app timezone — used to bucket chart data by day. */
export function dayKey(date: Date | string) {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: APP_TIMEZONE,
  }).format(new Date(date));
}

export function shortDayLabel(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, d)),
  );
}

/** The last `n` day keys, oldest first, ending today. */
export function lastNDayKeys(n: number, now: Date = new Date()) {
  const keys: string[] = [];
  for (let i = n - 1; i >= 0; i--) keys.push(dayKey(addDays(now, -i)));
  return keys;
}
