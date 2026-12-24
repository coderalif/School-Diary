/**
 * Centralized Bangladesh localization and domain rules for School Diary.
 */

export const BD_CONFIG = {
  timezone: "Asia/Dhaka",
  dateFormat: "DD/MM/YYYY",
  currency: "BDT",
  currencySymbol: "৳",
  phonePrefix: "+880",
} as const;

export const BD_PHONE_REGEX = /^\+8801[3-9]\d{8}$/;

/**
 * Normalizes Bangladeshi mobile numbers into canonical +8801XXXXXXXXX format.
 * Accepts 01XXXXXXXXX, 8801XXXXXXXXX, +8801XXXXXXXXX, or numbers with spaces/dashes.
 */
export function normalizeBDPhone(raw: string): string | null {
  const cleaned = raw.replace(/[\s-]/g, "");
  if (BD_PHONE_REGEX.test(cleaned)) return cleaned;
  if (/^8801[3-9]\d{8}$/.test(cleaned)) return `+${cleaned}`;
  if (/^01[3-9]\d{8}$/.test(cleaned)) return `+88${cleaned}`;
  return null;
}

/**
 * Formats integer paisa into Bangladeshi Taka (৳).
 * why: integer paisa avoids floating-point rounding drift in fee ledgers.
 */
export function formatBDT(paisa: number): string {
  const safePaisa = Number.isFinite(paisa) ? Math.trunc(paisa) : 0;
  const taka = safePaisa / 100;
  const hasFraction = safePaisa % 100 !== 0;

  return `${BD_CONFIG.currencySymbol}${new Intl.NumberFormat("en-BD", {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(taka)}`;
}

/**
 * Converts a BDT decimal input into integer paisa.
 */
export function bdtToPaisa(bdt: number): number {
  return Math.round(bdt * 100);
}

/**
 * Formats any valid date into DD/MM/YYYY in Asia/Dhaka timezone.
 */
export function formatDateBD(dateInput: Date | string | number): string {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: BD_CONFIG.timezone,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

/**
 * Returns YYYY-MM-DD in Asia/Dhaka timezone for attendance & diary date keys.
 */
export function toDhakaDateKey(input: Date | string = new Date()): string {
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid date for Asia/Dhaka dateKey conversion");
  }
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: BD_CONFIG.timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/**
 * Formats English and optional Bangla names consistently for display.
 */
export function formatBilingualName(name: string, nameBn?: string | null): string {
  return nameBn ? `${name} (${nameBn})` : name;
}
