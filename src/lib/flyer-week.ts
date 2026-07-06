/** Monday 00:00 local for the week containing `date`. */
export function startOfWeekMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** `YYYY-MM-DD` for the Monday that starts the week (local timezone). */
export function weekKeyFromDate(date = new Date()): string {
  const monday = startOfWeekMonday(date);
  const y = monday.getFullYear();
  const m = String(monday.getMonth() + 1).padStart(2, "0");
  const d = String(monday.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Normalize any date or week key string to the local Monday key. */
export function normalizeWeekKey(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  return weekKeyFromDate(date);
}

export function weekLabelFromDate(date = new Date()): string {
  const monday = startOfWeekMonday(date);
  return `WEEK OF ${monday.toLocaleDateString("en-US", { month: "short", day: "numeric" }).toUpperCase()}`;
}

export function thursdayDeadlineLabel(date = new Date()): string {
  const thursday = new Date(startOfWeekMonday(date));
  thursday.setDate(thursday.getDate() + 3);
  return thursday.toLocaleDateString("en-CA", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

export function fridayFlashLabel(date = new Date()): string {
  const friday = new Date(startOfWeekMonday(date));
  friday.setDate(friday.getDate() + 4);
  return friday
    .toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })
    .toUpperCase();
}

export function weekHeadingFromKey(weekKey: string): string {
  const monday = new Date(`${weekKey}T12:00:00`);
  if (Number.isNaN(monday.getTime())) return weekKey;
  return weekLabelFromDate(monday);
}
