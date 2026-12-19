/** Local-time date key, e.g. "2026-12-20". */
export function localDay(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Day key N days before (or after) a given day key. */
export function shiftDay(day: string, deltaDays: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const date = new Date(y, (m ?? 1) - 1, d);
  date.setDate(date.getDate() + deltaDays);
  return localDay(date);
}

/** "2026-12-20" → "Sat, Dec 20". */
export function prettyDay(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  const date = new Date(y, (m ?? 1) - 1, d);
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function isToday(day: string): boolean {
  return day === localDay();
}

/** "Today" / "Yesterday" / pretty date. */
export function dayLabel(day: string): string {
  if (isToday(day)) {
    return "Today";
  }
  if (day === shiftDay(localDay(), -1)) {
    return "Yesterday";
  }
  return prettyDay(day);
}
