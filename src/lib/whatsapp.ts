import { MAIN_PHONE } from "@/lib/data";

export const toWaNumber = (raw: string = MAIN_PHONE) => {
  const digits = (raw || "").replace(/\D/g, "");
  const noLeadingZero = digits.replace(/^0+/, "");

  if (noLeadingZero.length === 10) return `91${noLeadingZero}`;
  if (noLeadingZero.length === 12 && noLeadingZero.startsWith("91")) return noLeadingZero;
  return noLeadingZero;
};

export const formatTelHref = (raw: string = MAIN_PHONE) => {
  const wa = toWaNumber(raw);
  return wa ? `tel:+${wa}` : "";
};

export const buildWhatsAppUrl = (text?: string, rawPhone: string = MAIN_PHONE) => {
  const phone = toWaNumber(rawPhone);
  if (!phone) return "";
  // Use api.whatsapp.com/send directly instead of wa.me short-link redirect,
  // because wa.me server redirects can corrupt multi-byte UTF-8 emojis into .
  const base = `https://api.whatsapp.com/send?phone=${phone}`;
  return text ? `${base}&text=${encodeURIComponent(text)}` : base;
};

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const formatVisitDateDisplay = (rawDate: string): string => {
  const match = (rawDate || "").trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return rawDate;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const monthLabel = SHORT_MONTHS[monthIdx];
  if (!monthLabel || !Number.isFinite(day) || !Number.isFinite(year)) return rawDate;
  return `${day} ${monthLabel} ${year}`;
};

const formatRupees = (amount: number) => `\u20B9${Number(amount || 0).toLocaleString("en-IN")}`;

export interface WhatsAppBookingPayload {
  bookingId?: string;
  name: string;
  phone: string;
  date: string;
  slot: string;
  propertyTitles: string[];
  location?: string;
  caste?: string;
  charge?: number;
  brokerage?: number;
  total?: number;
  notes?: string;
}

export const buildBookingWhatsAppMessage = (payload: WhatsAppBookingPayload) => {
  const sections: string[] = [];

  sections.push("\u{1F3E0} New Property Booking Request");

  if (payload.bookingId) {
    sections.push(`\u{1F194} Booking ID: "${payload.bookingId}"`);
  }

  sections.push(
    [
      `\u{1F464} Customer: ${payload.name}`,
      `\u{1F4DE} Phone: ${payload.phone}`,
      `\u{1F4C5} Visit Date: ${formatVisitDateDisplay(payload.date)}`,
      `\u{23F0} Time Slot: ${payload.slot}`,
    ].join("\n")
  );

  const titles = (payload.propertyTitles || []).filter(Boolean);
  const propertyLines =
    titles.length > 0
      ? titles.map((title, idx) =>
          idx === 0 ? `\u{1F3E2} Property: ${title}` : `\u{1F3E2} ${title}`
        )
      : ["\u{1F3E2} Property: -"];
  if (payload.location) {
    propertyLines.push(`\u{1F4CD} Location: ${payload.location}`);
  }
  sections.push(propertyLines.join("\n"));

  if (payload.caste) {
    sections.push(`\u{1F465} Community: ${payload.caste}`);
  }

  const paymentLines: string[] = [];
  if (typeof payload.charge === "number") {
    paymentLines.push(`\u{1F4B0} Visit Charge: ${formatRupees(payload.charge)}`);
  }
  if (typeof payload.brokerage === "number" && payload.brokerage > 0) {
    paymentLines.push(`\u{1F91D} Brokerage: ${formatRupees(payload.brokerage)}`);
  }
  if (typeof payload.total === "number") {
    paymentLines.push(`\u{1F4B5} Total Payable: ${formatRupees(payload.total)}`);
  }
  if (paymentLines.length > 0) {
    sections.push(paymentLines.join("\n"));
  }

  if (payload.notes) {
    sections.push(`\u{1F4DD} Notes: ${payload.notes}`);
  }

  sections.push("Please confirm the booking and arrange the property visit.");

  return sections.join("\n\n");
};

export const openBookingWhatsApp = (payload: WhatsAppBookingPayload) => {
  if (typeof window === "undefined") return false;
  const url = buildWhatsAppUrl(buildBookingWhatsAppMessage(payload));
  if (!url) return false;
  const opened = window.open(url, "_blank", "noopener,noreferrer");
  return Boolean(opened);
};
