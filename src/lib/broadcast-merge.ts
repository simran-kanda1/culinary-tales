import type { BroadcastLogEntry } from "@/lib/types";
import { normalizeWeekKey } from "@/lib/flyer-week";

/** Merge remote + local broadcast logs without dropping entries missing from Firestore. */
export function mergeBroadcasts(
  remote: BroadcastLogEntry[],
  local: BroadcastLogEntry[],
): BroadcastLogEntry[] {
  const byId = new Map<string, BroadcastLogEntry>();
  for (const entry of [...remote, ...local]) {
    const existing = byId.get(entry.id);
    if (!existing) {
      byId.set(entry.id, entry);
      continue;
    }
    byId.set(entry.id, {
      ...existing,
      ...entry,
      imageUrl: entry.imageUrl ?? existing.imageUrl,
      storagePath: entry.storagePath ?? existing.storagePath,
      weekKey: entry.weekKey ?? existing.weekKey,
    });
  }
  return [...byId.values()].sort((a, b) =>
    a.sentAt < b.sentAt ? 1 : a.sentAt > b.sentAt ? -1 : 0,
  );
}

function weekKeyForEntry(entry: BroadcastLogEntry): string {
  if (entry.weekKey) return normalizeWeekKey(entry.weekKey);
  if (entry.sentAt) return normalizeWeekKey(new Date(entry.sentAt));
  return "unknown";
}

/** Keep only the newest flyer per kind within each week. */
function latestPerKind(items: BroadcastLogEntry[]): BroadcastLogEntry[] {
  const byKind = new Map<string, BroadcastLogEntry>();
  for (const entry of items) {
    const existing = byKind.get(entry.kind);
    if (!existing || entry.sentAt > existing.sentAt) byKind.set(entry.kind, entry);
  }
  return [...byKind.values()].sort((a, b) =>
    a.sentAt < b.sentAt ? 1 : a.sentAt > b.sentAt ? -1 : 0,
  );
}

export function groupBroadcastsByWeek(
  broadcasts: BroadcastLogEntry[],
): { weekKey: string; items: BroadcastLogEntry[]; latestAt: string }[] {
  const groups = new Map<string, BroadcastLogEntry[]>();

  for (const entry of broadcasts) {
    const key = weekKeyForEntry(entry);
    const list = groups.get(key) ?? [];
    list.push(entry);
    groups.set(key, list);
  }

  return [...groups.entries()]
    .map(([weekKey, items]) => {
      const deduped = latestPerKind(items);
      const latestAt = deduped.reduce(
        (max, item) => (item.sentAt > max ? item.sentAt : max),
        deduped[0]?.sentAt ?? "",
      );
      return { weekKey, items: deduped, latestAt };
    })
    .sort((a, b) => (a.latestAt < b.latestAt ? 1 : a.latestAt > b.latestAt ? -1 : 0));
}
