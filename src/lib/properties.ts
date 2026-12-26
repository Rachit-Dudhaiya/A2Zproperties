import { ALL_TIME_SLOTS, TIME_SLOTS_EVENING, TIME_SLOTS_MORNING, VISIT_CHARGE } from "@/lib/data";

export const DEFAULT_VISIT_CHARGE_DESCRIPTION =
  "Covers accompanied in-person site visit, key & owner coordination, and dedicated advisor support for up to 3 shortlisted properties.";

export interface PropertyRecord {
  id: string;
  title: string;
  type?: string;
  status?: string;
  availability_status?: string;
  last_verified?: string;
  price?: number | string;
  deposit?: number | string | null;
  security_deposit?: number | string | null;
  brokerage?: string | null;
  area?: number | string | null;
  carpet_area?: number | string | null;
  carpetArea?: number | string | null;
  super_builtup?: number | string | null;
  superBuiltup?: number | string | null;
  bedrooms?: number | string | null;
  bhk?: number | string | null;
  bathrooms?: number | string | null;
  furnishing?: string | null;
  furnished?: string | null;
  listed_by?: string | null;
  listedBy?: string | null;
  bachelors_allowed?: string | boolean | null;
  bachelorsAllowed?: string | boolean | null;
  floor_no?: string | number | null;
  floorNo?: string | number | null;
  floor?: string | number | null;
  total_floors?: string | number | null;
  totalFloors?: string | number | null;
  car_parking?: string | null;
  carParking?: string | null;
  facing?: string | null;
  project_status?: string | null;
  projectStatus?: string | null;
  maintenance?: string | number | null;
  maintenance_monthly?: string | number | null;
  maintenanceMonthly?: string | number | null;
  location?: string | null;
  address?: string | null;
  description?: string | null;
  features?: string[] | null;
  images?: string[] | null;
  image_url?: string | null;
  image?: string | null;
  photos?: string[] | null;
  is_featured?: boolean | string | null;
  isFeatured?: boolean | null;
  video_url?: string | null;
  instagram_reel_url?: string | null;
  walkthrough_url?: string | null;
  has_walkthrough?: boolean | null;
  owner_name?: string | null;
  owner_phone?: string | null;
  visit_charge_enabled?: boolean | null;
  visit_charge?: number | string | null;
  visit_charge_description?: string | null;
  visit_slots_mode?: "default" | "custom" | null;
  visit_slots?: string[] | null;
  createdAt?: { seconds?: number } | any;
  updatedAt?: { seconds?: number } | any;
}

export interface PropertyFilterCriteria {
  search?: string;
  type?: string;
  location?: string;
  status?: string;
  budget?: string;
  bhk?: string;
  furnishing?: string;
  availability?: string;
}

export function getPropertyImages(property: any): string[] {
  if (!property) return [];
  const rawList: string[] = [];
  const pushValid = (val: unknown) => {
    if (typeof val === "string" && val.trim() !== "" && !rawList.includes(val.trim())) {
      rawList.push(val.trim());
    }
  };

  if (Array.isArray(property.images)) property.images.forEach(pushValid);
  if (Array.isArray(property.photos)) property.photos.forEach(pushValid);
  if (Array.isArray(property.gallery)) property.gallery.forEach(pushValid);
  pushValid(property.image_url);
  pushValid(property.image);
  pushValid(property.photo_url);

  return rawList;
}

export function getWalkthroughUrl(property: any): string | null {
  if (!property) return null;
  const candidate = property.instagram_reel_url || property.video_url || property.walkthrough_url;
  return typeof candidate === "string" && candidate.trim() !== "" ? candidate.trim() : null;
}

export function parsePropertyPrice(property: any): number {
  const raw = property?.price;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : NaN;
  if (typeof raw === "string") {
    const cleaned = raw.replace(/[^0-9.]/g, "");
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) && cleaned !== "" ? parsed : NaN;
  }
  return NaN;
}

export function normalizePropertyCategory(type: unknown): string {
  const lower = String(type || "").trim().toLowerCase();
  if (/flat|apartment|bhk|residential|penthouse|studio/.test(lower)) return "flat";
  if (/bungalow|villa|tenement|row house|independent house/.test(lower)) return "bungalow";
  if (/commercial|shop|retail|showroom/.test(lower)) return "commercial";
  if (/office|corporate|workspace/.test(lower)) return "office";
  if (/plot|land|industrial land/.test(lower)) return "plot";
  return lower;
}

export function normalizePropertyIntent(status: unknown): "rent" | "sale" | "other" {
  const lower = String(status || "").trim().toLowerCase();
  if (/rent|rented|lease/.test(lower)) return "rent";
  if (/sell|sold|sale/.test(lower)) return "sale";
  return "other";
}

export function isPropertyUnavailable(property: any): boolean {
  const avail = String(property?.availability_status || "").trim().toLowerCase();
  if (["unavailable", "rented", "sold", "leased", "inactive"].includes(avail)) return true;
  const status = String(property?.status || "").trim().toLowerCase();
  return status === "rented" || status === "sold" || status === "unavailable";
}

export function getPropertyAvailabilityLabel(property: any): string {
  const avail = String(property?.availability_status || "").trim().toLowerCase();
  if (avail === "rented" || avail === "leased") return "Rented Out";
  if (avail === "sold") return "Sold Out";
  if (avail === "unavailable" || avail === "inactive") return "Currently Unavailable";
  const status = String(property?.status || "").trim().toLowerCase();
  if (status === "rented") return "Rented Out";
  if (status === "sold") return "Sold Out";
  return "Available";
}

export function matchesPropertyFilters(property: any, criteria: PropertyFilterCriteria): boolean {
  const q = (criteria.search || "").trim().toLowerCase();
  if (q) {
    const title = String(property?.title || "").toLowerCase();
    const loc = String(property?.location || "").toLowerCase();
    const addr = String(property?.address || "").toLowerCase();
    if (!title.includes(q) && !loc.includes(q) && !addr.includes(q)) return false;
  }

  const typeFilter = criteria.type || "all";
  if (typeFilter !== "all") {
    const t = String(property?.type || "").toLowerCase();
    const filterLower = typeFilter.toLowerCase();
    if (filterLower === "residential" || filterLower === "flat") {
      if (!/flat|residential|apartment|house|bhk|studio/.test(t)) return false;
    } else if (filterLower === "commercial" || filterLower === "office") {
      if (!/commercial|shop|office|retail/.test(t)) return false;
    } else if (filterLower === "land" || filterLower === "plot") {
      if (!/land|plot|site/.test(t)) return false;
    } else if (filterLower === "bungalow") {
      if (!/bungalow|villa|row house/.test(t)) return false;
    } else if (!t.includes(filterLower)) {
      return false;
    }
  }

  const locationFilter = criteria.location || "all";
  if (locationFilter !== "all") {
    const loc = String(property?.location || "").trim().toLowerCase();
    if (loc !== locationFilter.toLowerCase()) return false;
  }

  const statusFilter = criteria.status || "all";
  if (statusFilter !== "all") {
    const intent = normalizePropertyIntent(property?.status);
    if (statusFilter === "sale" && intent !== "sale") return false;
    if (statusFilter === "rent" && intent !== "rent") return false;
  }

  const budgetFilter = criteria.budget || "all";
  if (budgetFilter !== "all") {
    const price = parsePropertyPrice(property);
    if (!Number.isFinite(price)) return false;
    if (budgetFilter === "under-15000" && price > 15000) return false;
    else if (budgetFilter === "15000-30000" && (price < 15000 || price > 30000)) return false;
    else if (budgetFilter === "30000-60000" && (price < 30000 || price > 60000)) return false;
    else if (budgetFilter === "above-60000" && price < 60000) return false;
    else if (budgetFilter.endsWith("+")) {
      const min = Number(budgetFilter.replace("+", ""));
      if (Number.isFinite(min) && price < min) return false;
    } else if (budgetFilter.includes("-") && !["under-15000", "15000-30000", "30000-60000"].includes(budgetFilter)) {
      const [minRaw, maxRaw] = budgetFilter.split("-");
      const min = Number(minRaw);
      const max = Number(maxRaw);
      if (Number.isFinite(min) && price < min) return false;
      if (Number.isFinite(max) && price > max) return false;
    }
  }

  const bhkFilter = criteria.bhk || "all";
  if (bhkFilter !== "all") {
    const rawBhk = Number(property?.bedrooms ?? property?.bhk);
    const title = String(property?.title || "").toLowerCase();
    if (bhkFilter === "4+") {
      const matched = (Number.isFinite(rawBhk) && rawBhk >= 4) || /\b[4-9]\s*bhk\b/.test(title);
      if (!matched) return false;
    } else {
      const target = Number(bhkFilter);
      const matched =
        (Number.isFinite(rawBhk) && rawBhk === target) ||
        new RegExp(`\\b${target}\\s*bhk\\b`).test(title);
      if (!matched) return false;
    }
  }

  const furnishingFilter = criteria.furnishing || "all";
  if (furnishingFilter !== "all") {
    const furn = String(property?.furnishing ?? property?.furnished ?? "").trim().toLowerCase();
    if (furnishingFilter === "furnished") {
      if (!furn.includes("furnish") || furn.includes("semi") || furn.includes("unfurnish")) return false;
    } else if (furnishingFilter === "semi-furnished") {
      if (!furn.includes("semi")) return false;
    } else if (furnishingFilter === "unfurnished") {
      if (!furn.includes("unfurnish")) return false;
    }
  }

  const availabilityFilter = criteria.availability || "all";
  if (availabilityFilter === "available" && isPropertyUnavailable(property)) {
    return false;
  }

  return true;
}

export function sortProperties(properties: any[], sortBy: string): any[] {
  return [...properties].sort((a, b) => {
    if (sortBy === "price_asc") {
      return (parsePropertyPrice(a) || 0) - (parsePropertyPrice(b) || 0);
    }
    if (sortBy === "price_desc") {
      return (parsePropertyPrice(b) || 0) - (parsePropertyPrice(a) || 0);
    }
    if (sortBy === "newest") {
      const aTime = a?.createdAt?.seconds || 0;
      const bTime = b?.createdAt?.seconds || 0;
      return bTime - aTime;
    }
    // Default: available + featured first
    const aUnavail = Number(isPropertyUnavailable(a));
    const bUnavail = Number(isPropertyUnavailable(b));
    if (aUnavail !== bUnavail) return aUnavail - bUnavail;

    const aFeatured = Boolean(a?.is_featured ?? a?.isFeatured);
    const bFeatured = Boolean(b?.is_featured ?? b?.isFeatured);
    return Number(bFeatured) - Number(aFeatured);
  });
}

export function getSimilarProperties(property: any, allProperties: any[], limit = 3): any[] {
  if (!property || !allProperties.length) return [];
  const currentType = String(property.type || "").trim().toLowerCase();
  const targetCategory = normalizePropertyCategory(currentType);

  return allProperties
    .filter((p) => {
      if (p.id === property.id || isPropertyUnavailable(p)) return false;
      const otherCategory = normalizePropertyCategory(p.type);
      if (targetCategory && otherCategory === targetCategory) return true;
      if (currentType && String(p.type || "").toLowerCase().includes(currentType)) return true;
      return false;
    })
    .slice(0, limit);
}

export function getAreaLandingUrl(areaName: string): string {
  const lower = (areaName || "").toLowerCase();
  if (lower.includes("mavdi")) return "/rent-mavdi";
  if (lower.includes("150")) return "/rent-150-feet-ring-road";
  if (lower.includes("goverdhan")) return "/rent-goverdhan-chowk";
  if (lower.includes("nana mava")) return "/rent-nana-mava";
  if (lower.includes("kalawad")) return "/rent-kalawad-road";
  if (lower.includes("race course")) return "/rent-race-course";
  if (lower.includes("university")) return "/rent-university-road";
  if (lower.includes("raiya")) return "/rent-raiya-road";
  if (lower.includes("amin marg")) return "/rent-amin-marg";
  return "/flats-for-rent-rajkot";
}

export interface PropertyVisitChargeConfig {
  hasCustomCharge: boolean;
  amount: number;
  description: string;
}

export function getPropertyVisitChargeConfig(
  property?: Partial<PropertyRecord> | null
): PropertyVisitChargeConfig {
  const description =
    String(property?.visit_charge_description || "").trim() || DEFAULT_VISIT_CHARGE_DESCRIPTION;
  const raw = property?.visit_charge;
  const parsed = raw !== undefined && raw !== null && raw !== "" ? Number(raw) : NaN;

  if (property?.visit_charge_enabled) {
    const amount = Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : VISIT_CHARGE;
    return { hasCustomCharge: true, amount, description };
  }

  return { hasCustomCharge: false, amount: VISIT_CHARGE, description };
}

export interface ResolvedVisitCharge {
  amount: number;
  isCustomPropertyCharge: boolean;
  isFreeByFirstVisit: boolean;
  description: string;
}

export function resolveVisitChargeForProperties(
  properties: Array<Partial<PropertyRecord> | null | undefined>,
  isFirstBooking: boolean
): ResolvedVisitCharge {
  const valid = (properties || []).filter(Boolean) as Array<Partial<PropertyRecord>>;
  const configs = valid.map((p) => getPropertyVisitChargeConfig(p));
  const customConfigs = configs.filter((c) => c.hasCustomCharge);

  if (customConfigs.length > 0) {
    const primary = customConfigs.reduce((best, curr) =>
      curr.amount > best.amount ? curr : best
    );
    const uniqueDescriptions = Array.from(
      new Set(customConfigs.map((c) => c.description).filter(Boolean))
    );
    return {
      amount: primary.amount,
      isCustomPropertyCharge: true,
      isFreeByFirstVisit: false,
      description: uniqueDescriptions.join(" • ") || DEFAULT_VISIT_CHARGE_DESCRIPTION,
    };
  }

  const customDesc = valid
    .map((p) => String(p?.visit_charge_description || "").trim())
    .find(Boolean);

  return {
    amount: isFirstBooking ? 0 : VISIT_CHARGE,
    isCustomPropertyCharge: false,
    isFreeByFirstVisit: isFirstBooking,
    description: customDesc || DEFAULT_VISIT_CHARGE_DESCRIPTION,
  };
}

export function parseSlotToMinutes(timeSlot: string): number | null {
  const match = String(timeSlot || "")
    .trim()
    .match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let hh = Number(match[1]) % 12;
  const mm = Number(match[2]);
  if (match[3].toUpperCase() === "PM") hh += 12;
  return hh * 60 + mm;
}

export function getSlotsInRange(startSlot: string, endSlot: string): string[] {
  const startMin = parseSlotToMinutes(startSlot);
  const endMin = parseSlotToMinutes(endSlot);
  if (startMin === null || endMin === null) return [];
  const low = Math.min(startMin, endMin);
  const high = Math.max(startMin, endMin);
  return ALL_TIME_SLOTS.filter((s) => {
    const mins = parseSlotToMinutes(s);
    return mins !== null && mins >= low && mins <= high;
  });
}

export interface PropertyVisitSlotsConfig {
  mode: "default" | "custom";
  slots: string[];
}

export function getPropertyVisitSlotsConfig(
  property?: Partial<PropertyRecord> | null
): PropertyVisitSlotsConfig {
  if (property?.visit_slots_mode === "custom") {
    const rawSet = new Set(Array.isArray(property.visit_slots) ? property.visit_slots : []);
    return {
      mode: "custom",
      slots: ALL_TIME_SLOTS.filter((s) => rawSet.has(s)),
    };
  }
  return {
    mode: "default",
    slots: [...ALL_TIME_SLOTS],
  };
}

export interface ResolvedVisitSlots {
  hasCustomSchedule: boolean;
  allowedSlots: string[];
  morningSlots: string[];
  eveningSlots: string[];
}

export function resolveAvailableVisitSlots(
  properties: Array<Partial<PropertyRecord> | null | undefined>
): ResolvedVisitSlots {
  const valid = (properties || []).filter(Boolean) as Array<Partial<PropertyRecord>>;
  const customConfigs = valid
    .map((p) => getPropertyVisitSlotsConfig(p))
    .filter((cfg) => cfg.mode === "custom");

  if (customConfigs.length === 0) {
    return {
      hasCustomSchedule: false,
      allowedSlots: [...ALL_TIME_SLOTS],
      morningSlots: [...TIME_SLOTS_MORNING],
      eveningSlots: [...TIME_SLOTS_EVENING],
    };
  }

  let allowed = [...ALL_TIME_SLOTS];
  for (const cfg of customConfigs) {
    const set = new Set(cfg.slots);
    allowed = allowed.filter((s) => set.has(s));
  }

  const allowedSet = new Set(allowed);
  return {
    hasCustomSchedule: true,
    allowedSlots: allowed,
    morningSlots: TIME_SLOTS_MORNING.filter((s) => allowedSet.has(s)),
    eveningSlots: TIME_SLOTS_EVENING.filter((s) => allowedSet.has(s)),
  };
}
