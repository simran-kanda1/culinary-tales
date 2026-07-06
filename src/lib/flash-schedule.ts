import type { MenuItem } from "@/lib/types";
import { SCHEDULE_COPY } from "@/lib/constants";

/** Friday and Saturday in the visitor's local timezone */
export function isFlashMenuDay(date = new Date()): boolean {
  const day = date.getDay();
  return day === 5 || day === 6;
}

export function getCustomerFlashMenu(flashMenu: MenuItem[], date = new Date()): MenuItem[] {
  return isFlashMenuDay(date) ? flashMenu : [];
}

export const FLASH_MENU_VISIBILITY_NOTE = `Flash add-ons are shown ${SCHEDULE_COPY.flashMenuSent} through ${SCHEDULE_COPY.flashOrderDue}.`;
