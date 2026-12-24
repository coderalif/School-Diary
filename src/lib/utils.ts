import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export {
  BD_PHONE_REGEX,
  bdtToPaisa,
  formatBDT,
  formatBDT as formatBDTFromPaisa,
  formatBilingualName,
  formatDateBD,
  normalizeBDPhone,
  toDhakaDateKey,
} from "@/lib/config/bd";

/**
 * Merges Tailwind CSS class names cleanly, resolving conflicting utility classes.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
