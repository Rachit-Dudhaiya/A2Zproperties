const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/**
 * Parse a YYYY-MM-DD date string and 12-hour time slot (e.g. "10:30 AM") into a UTC Date representing IST.
 */
export function parseIstSlotDateTime(dateStr: string, timeSlot: string): Date | null {
  if (!dateStr || !timeSlot) return null;
  const dateParts = dateStr.split("-").map(Number);
  if (dateParts.length !== 3 || dateParts.some((n) => !Number.isFinite(n))) return null;
  const [y, m, d] = dateParts;

  const match = timeSlot.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;

  let hh = Number(match[1]) % 12;
  const mm = Number(match[2]);
  if (match[3].toUpperCase() === "PM") hh += 12;

  const utcMillis = Date.UTC(y, m - 1, d, hh, mm) - IST_OFFSET_MS;
  return new Date(utcMillis);
}

/**
 * Returns today's date string in IST (YYYY-MM-DD).
 */
export function getTodayIstDateString(): string {
  const nowIst = new Date(Date.now() + IST_OFFSET_MS);
  const y = nowIst.getUTCFullYear();
  const m = String(nowIst.getUTCMonth() + 1).padStart(2, "0");
  const d = String(nowIst.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Checks whether a slot on a given date has already passed (or falls within cutoffMinutes).
 */
export function isSlotPast(dateStr: string, timeSlot: string, cutoffMinutes = 30): boolean {
  const slotDate = parseIstSlotDateTime(dateStr, timeSlot);
  if (!slotDate) return false;
  return slotDate.getTime() <= Date.now() + cutoffMinutes * 60 * 1000;
}

/**
 * Generate a Google Calendar event URL with a 1-hour reminder
 */
export function generateGoogleCalendarUrl(params: {
  title: string;
  date: string; // yyyy-MM-dd
  timeSlot: string; // e.g. "10:00 AM"
  description?: string;
  location?: string;
}): string {
  const { title, date, timeSlot, description, location } = params;

  const startDate = parseIstSlotDateTime(date, timeSlot);
  if (!startDate) return "";

  const endDate = new Date(startDate.getTime() + 30 * 60 * 1000);
  const formatDate = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

  const url = new URL("https://calendar.google.com/calendar/render");
  url.searchParams.set("action", "TEMPLATE");
  url.searchParams.set("text", title);
  url.searchParams.set("dates", `${formatDate(startDate)}/${formatDate(endDate)}`);
  if (description) url.searchParams.set("details", description);
  if (location) url.searchParams.set("location", location);
  url.searchParams.set("crm", "DISPLAY:popup:60");

  return url.toString();
}

export function generateIcsEvent(params: {
  uid: string;
  title: string;
  start: Date;
  end: Date;
  description?: string;
  location?: string;
}): string {
  const { uid, title, start, end, description, location } = params;
  const formatDate = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

  return `BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//AtoZProperties//EN\nCALSCALE:GREGORIAN\nBEGIN:VEVENT\nUID:${uid}\nSUMMARY:${title}\nDTSTAMP:${formatDate(new Date())}Z\nDTSTART:${formatDate(start)}Z\nDTEND:${formatDate(end)}Z\nDESCRIPTION:${(description || "").replace(/\n/g, "\\n")}\nLOCATION:${location || ""}\nBEGIN:VALARM\nTRIGGER:-PT30M\nACTION:DISPLAY\nDESCRIPTION:Reminder\nEND:VALARM\nEND:VEVENT\nEND:VCALENDAR`;
}
