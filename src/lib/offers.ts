export const OFFER_SETTINGS_COLLECTION = "site_settings";
export const OFFER_SETTINGS_DOC_ID = "offer_settings";

export interface OfferSettings {
  homeCtaTitle: string;
  homeCtaDescription: string;
  ctaButtonText: string;
  landingCtaTitle: string;
  landingCtaDescription: string;
  aboutVisitTitle: string;
  aboutVisitDescription: string;
  updatedAt?: unknown;
}

export const DEFAULT_OFFER_SETTINGS: OfferSettings = {
  homeCtaTitle: "Your First Property Tour Is Free",
  homeCtaDescription:
    "Tour up to 3 verified properties with a dedicated advisor. Your first guided visit is free; later visits are ₹200. Available 7 days a week: 10:00 AM – 1:00 PM & 4:00 PM – 10:00 PM.",
  ctaButtonText: "Book First Visit Free",
  landingCtaTitle: "Want an In-Person Property Visit?",
  landingCtaDescription:
    "Your first guided site visit is FREE. Every later site visit costs ₹200. No fake pictures, zero misrepresentation.",
  aboutVisitTitle: "Assisted Site Visits",
  aboutVisitDescription:
    "We value your schedule. Our structured ₹200 visit model allows you to tour up to 3 shortlisted properties with a dedicated chaperone.",
};

function pickText(value: unknown, fallback: string): string {
  const s = typeof value === "string" ? value.trim() : "";
  return s || fallback;
}

export function normalizeOfferSettings(raw?: Partial<OfferSettings> | null): OfferSettings {
  return {
    homeCtaTitle: pickText(raw?.homeCtaTitle, DEFAULT_OFFER_SETTINGS.homeCtaTitle),
    homeCtaDescription: pickText(raw?.homeCtaDescription, DEFAULT_OFFER_SETTINGS.homeCtaDescription),
    ctaButtonText: pickText(raw?.ctaButtonText, DEFAULT_OFFER_SETTINGS.ctaButtonText),
    landingCtaTitle: pickText(raw?.landingCtaTitle, DEFAULT_OFFER_SETTINGS.landingCtaTitle),
    landingCtaDescription: pickText(raw?.landingCtaDescription, DEFAULT_OFFER_SETTINGS.landingCtaDescription),
    aboutVisitTitle: pickText(raw?.aboutVisitTitle, DEFAULT_OFFER_SETTINGS.aboutVisitTitle),
    aboutVisitDescription: pickText(raw?.aboutVisitDescription, DEFAULT_OFFER_SETTINGS.aboutVisitDescription),
    updatedAt: raw?.updatedAt,
  };
}
