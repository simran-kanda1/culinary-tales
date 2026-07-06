import type { User } from "@/lib/types";

export function userNeedsPhone(user: User | null | undefined): boolean {
  if (!user) return false;
  if (user.role === "admin" || user.role === "kitchen") return false;
  return !user.phone?.trim();
}
