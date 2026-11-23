const TIME_ZONE = "America/Bogota";

const dateFormatter = new Intl.DateTimeFormat("es-CO", {
  timeZone: TIME_ZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const longDateFormatter = new Intl.DateTimeFormat("es-CO", {
  timeZone: TIME_ZONE,
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const timeFormatter = new Intl.DateTimeFormat("es-CO", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const weekdayFormatter = new Intl.DateTimeFormat("es-CO", {
  timeZone: TIME_ZONE,
  weekday: "short",
});

const dayFormatter = new Intl.DateTimeFormat("es-CO", {
  timeZone: TIME_ZONE,
  day: "2-digit",
});

const monthFormatter = new Intl.DateTimeFormat("es-CO", {
  timeZone: TIME_ZONE,
  month: "long",
});

const keyFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function clean(value: string): string {
  return value.replace(/\./g, "").replace(/\s+/g, " ").trim();
}

export function formatDate(iso: string): string {
  return clean(dateFormatter.format(new Date(iso)));
}

export function formatDateLong(iso: string): string {
  const value = clean(longDateFormatter.format(new Date(iso)));
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function formatTime(iso: string): string {
  return timeFormatter.format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  return `${formatDate(iso)} · ${formatTime(iso)}`;
}

export function formatWeekday(iso: string): string {
  return clean(weekdayFormatter.format(new Date(iso)));
}

export function formatDayNumber(iso: string): string {
  return dayFormatter.format(new Date(iso));
}

export function formatMonth(iso: string): string {
  const value = clean(monthFormatter.format(new Date(iso)));
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function dateKey(iso: string): string {
  return keyFormatter.format(new Date(iso));
}

export function todayKey(): string {
  return keyFormatter.format(new Date());
}

export function dateFromKey(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
}

export function addDaysKey(key: string, offset: number): string {
  const [year, month, day] = key.split("-").map(Number);
  const value = new Date(Date.UTC(year, month - 1, day + offset, 12, 0, 0));
  return keyFormatter.format(value);
}

export function startOfWeekKey(key: string): string {
  const [year, month, day] = key.split("-").map(Number);
  const value = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const weekday = value.getUTCDay();
  const offset = (weekday + 6) % 7;
  return addDaysKey(key, -offset);
}

export function weekKeys(startKey: string): string[] {
  return Array.from({ length: 7 }, (_, index) => addDaysKey(startKey, index));
}

export function startOfMonthKey(key: string): string {
  return `${key.slice(0, 8)}01`;
}

export function isoAtBogota(daysOffset: number, hour: number, minute = 0): string {
  const [year, month, day] = todayKey().split("-").map(Number);
  const value = new Date(Date.UTC(year, month - 1, day + daysOffset, hour + 5, minute, 0));
  return value.toISOString();
}

export function isoAtBogotaDate(key: string, hour: number, minute = 0): string {
  const [year, month, day] = key.split("-").map(Number);
  const value = new Date(Date.UTC(year, month - 1, day, hour + 5, minute, 0));
  return value.toISOString();
}

export function isoAtBogotaDateEnd(key: string): string {
  return isoAtBogotaDate(key, 23, 59);
}

export function ageFromDate(iso: string): number {
  const birth = new Date(iso);
  const today = new Date();
  let age = today.getUTCFullYear() - birth.getUTCFullYear();
  const month = today.getUTCMonth() - birth.getUTCMonth();
  if (month < 0 || (month === 0 && today.getUTCDate() < birth.getUTCDate())) {
    age -= 1;
  }
  return Math.max(age, 0);
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "MC";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("es-CO").format(value);
}

export function formatPercent(value: number): string {
  return `${new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 }).format(value)}%`;
}
