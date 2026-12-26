import { describe, it, expect } from "vitest";
import {
  getPropertyImages,
  isPropertyUnavailable,
  getPropertyAvailabilityLabel,
  matchesPropertyFilters,
  sortProperties,
  getSimilarProperties,
  getAreaLandingUrl,
  getPropertyVisitChargeConfig,
  resolveVisitChargeForProperties,
  DEFAULT_VISIT_CHARGE_DESCRIPTION,
  getSlotsInRange,
  getPropertyVisitSlotsConfig,
  resolveAvailableVisitSlots,
} from "@/lib/properties";
import { parseIstSlotDateTime, isSlotPast, generateGoogleCalendarUrl } from "@/lib/calendar";
import { buildBookingWhatsAppMessage, buildWhatsAppUrl, formatTelHref, toWaNumber } from "@/lib/whatsapp";
import { formatPrice, toTitleCase, getOptimizedCloudinaryUrl } from "@/lib/data";
import { resolveApiBaseUrl } from "@/lib/notifications";
import { isValidPhone, isValidEmail } from "@/lib/validation";
import { DEFAULT_OFFER_SETTINGS, normalizeOfferSettings } from "@/lib/offers";

describe("properties helpers", () => {
  const sampleProperties = [
    {
      id: "p1",
      title: "2 bhk furnished flat in mavdi",
      type: "Flat",
      status: "For Rent",
      availability_status: "available",
      price: 15000,
      bedrooms: 2,
      furnishing: "Furnished",
      location: "Mavdi",
      is_featured: true,
      images: ["https://res.cloudinary.com/demo/image/upload/v1/sample.jpg"],
    },
    {
      id: "p2",
      title: "Office Space at 150 Feet Ring Road",
      type: "Office",
      status: "For Rent",
      availability_status: "rented",
      price: 35000,
      furnishing: "Semi-Furnished",
      location: "150 Feet Ring Road",
      is_featured: false,
      image_url: "https://res.cloudinary.com/demo/image/upload/v1/office.jpg",
    },
    {
      id: "p3",
      title: "3 BHK Flat in Kalawad Road",
      type: "Flat",
      status: "For Rent",
      availability_status: "available",
      price: 25000,
      bedrooms: 3,
      furnishing: "Unfurnished",
      location: "Kalawad Road",
      is_featured: false,
    },
  ];

  it("extracts unique property images across fields", () => {
    expect(getPropertyImages(sampleProperties[0])).toHaveLength(1);
    expect(getPropertyImages(sampleProperties[1])).toEqual([
      "https://res.cloudinary.com/demo/image/upload/v1/office.jpg",
    ]);
    expect(getPropertyImages({ images: ["a.jpg", "a.jpg"], image_url: "a.jpg" })).toEqual(["a.jpg"]);
  });

  it("detects availability status accurately", () => {
    expect(isPropertyUnavailable(sampleProperties[0])).toBe(false);
    expect(isPropertyUnavailable(sampleProperties[1])).toBe(true);
    expect(getPropertyAvailabilityLabel(sampleProperties[1])).toBe("Rented Out");
  });

  it("filters by BHK, furnishing, budget, and availability", () => {
    expect(
      matchesPropertyFilters(sampleProperties[0], {
        bhk: "2",
        furnishing: "furnished",
        budget: "under-15000",
        availability: "available",
      })
    ).toBe(true);

    expect(
      matchesPropertyFilters(sampleProperties[1], { availability: "available" })
    ).toBe(false);

    expect(
      matchesPropertyFilters(sampleProperties[2], { furnishing: "unfurnished", bhk: "3" })
    ).toBe(true);
  });

  it("sorts available featured properties first and excludes unavailable from similar properties", () => {
    const sorted = sortProperties(sampleProperties, "featured");
    expect(sorted[0].id).toBe("p1");
    expect(sorted[sorted.length - 1].id).toBe("p2");

    const similar = getSimilarProperties(sampleProperties[0], sampleProperties);
    expect(similar.map((p) => p.id)).toEqual(["p3"]);
  });

  it("maps Rajkot area names to landing URLs", () => {
    expect(getAreaLandingUrl("150 Feet Ring Road")).toBe("/rent-150-feet-ring-road");
    expect(getAreaLandingUrl("Mavdi")).toBe("/rent-mavdi");
  });

  it("resolves per-property site visit charge and explanation reason", () => {
    const defaultConfig = getPropertyVisitChargeConfig(sampleProperties[0]);
    expect(defaultConfig.hasCustomCharge).toBe(false);
    expect(defaultConfig.description).toBe(DEFAULT_VISIT_CHARGE_DESCRIPTION);

    const customChargedProperty = {
      ...sampleProperties[0],
      visit_charge_enabled: true,
      visit_charge: 200,
      visit_charge_description: "Owner key coordination & society entry pass fee.",
    };
    const customFreeProperty = {
      ...sampleProperties[2],
      visit_charge_enabled: true,
      visit_charge: 0,
      visit_charge_description: "Promotional zero-fee visit for this flat.",
    };

    // Standard policy preserves first-visit-free when no custom property charge is enabled
    expect(resolveVisitChargeForProperties([sampleProperties[0]], true).amount).toBe(0);
    expect(resolveVisitChargeForProperties([sampleProperties[0]], false).amount).toBe(200);

    // Custom ₹200 charge applies with its configured reason even on a user's first booking
    const customResult = resolveVisitChargeForProperties([customChargedProperty], true);
    expect(customResult.amount).toBe(200);
    expect(customResult.isCustomPropertyCharge).toBe(true);
    expect(customResult.description).toBe("Owner key coordination & society entry pass fee.");

    // Custom ₹0 overrides standard subsequent ₹200 charge
    expect(resolveVisitChargeForProperties([customFreeProperty], false).amount).toBe(0);

    // Multi-property bundle takes highest custom charge and combines unique descriptions
    const bundleResult = resolveVisitChargeForProperties(
      [customFreeProperty, customChargedProperty],
      true
    );
    expect(bundleResult.amount).toBe(200);
    expect(bundleResult.description).toContain("Promotional zero-fee visit");
    expect(bundleResult.description).toContain("Owner key coordination");
  });

  it("normalizes dynamic offer settings with defaults when blank or missing", () => {
    expect(normalizeOfferSettings(null)).toEqual(DEFAULT_OFFER_SETTINGS);

    const updated = normalizeOfferSettings({
      homeCtaTitle: "Weekend Free Guided Visits",
      aboutVisitDescription: "Updated assisted visit description",
      ctaButtonText: "   ",
    });

    expect(updated.homeCtaTitle).toBe("Weekend Free Guided Visits");
    expect(updated.aboutVisitDescription).toBe("Updated assisted visit description");
    expect(updated.ctaButtonText).toBe(DEFAULT_OFFER_SETTINGS.ctaButtonText);
  });

  it("expands time ranges and resolves custom vs default property visit slots", () => {
    const morningWindow = getSlotsInRange("10:00 AM", "1:00 PM");
    const eveningWindow = getSlotsInRange("6:00 PM", "8:00 PM");

    expect(morningWindow).toEqual([
      "10:00 AM",
      "10:30 AM",
      "11:00 AM",
      "11:30 AM",
      "12:00 PM",
      "12:30 PM",
      "1:00 PM",
    ]);
    expect(eveningWindow).toEqual(["6:00 PM", "6:30 PM", "7:00 PM", "7:30 PM", "8:00 PM"]);

    const defaultProp = sampleProperties[0];
    expect(getPropertyVisitSlotsConfig(defaultProp).mode).toBe("default");
    expect(resolveAvailableVisitSlots([defaultProp]).hasCustomSchedule).toBe(false);
    expect(resolveAvailableVisitSlots([defaultProp]).allowedSlots).toHaveLength(20);

    const customProp = {
      ...sampleProperties[0],
      visit_slots_mode: "custom" as const,
      visit_slots: [...morningWindow, ...eveningWindow],
    };

    const resolvedCustom = resolveAvailableVisitSlots([customProp, defaultProp]);
    expect(resolvedCustom.hasCustomSchedule).toBe(true);
    expect(resolvedCustom.allowedSlots).toEqual([...morningWindow, ...eveningWindow]);
    expect(resolvedCustom.allowedSlots).not.toContain("4:00 PM");
    expect(resolvedCustom.allowedSlots).not.toContain("9:00 PM");

    const eveningOnlyProp = {
      ...sampleProperties[2],
      visit_slots_mode: "custom" as const,
      visit_slots: eveningWindow,
    };
    expect(resolveAvailableVisitSlots([customProp, eveningOnlyProp]).allowedSlots).toEqual(eveningWindow);
  });
});

describe("calendar & IST slot helpers", () => {
  it("parses IST slots into accurate UTC timestamps", () => {
    const dt = parseIstSlotDateTime("2026-12-27", "10:00 AM");
    expect(dt).not.toBeNull();
    // 10:00 IST == 04:30 UTC
    expect(dt?.toISOString()).toBe("2026-12-27T04:30:00.000Z");
  });

  it("detects past slots", () => {
    expect(isSlotPast("2020-01-01", "10:00 AM")).toBe(true);
    expect(isSlotPast("2099-01-01", "10:00 AM")).toBe(false);
  });

  it("builds Google Calendar template URLs", () => {
    const url = generateGoogleCalendarUrl({
      title: "Site Visit",
      date: "2026-12-27",
      timeSlot: "4:30 PM",
      location: "Rajkot",
    });
    expect(url).toContain("calendar.google.com/calendar/render");
    expect(url).toContain("action=TEMPLATE");
  });
});

describe("whatsapp, formatting & validation helpers", () => {
  it("normalizes Indian phone numbers for WhatsApp and tel links", () => {
    expect(toWaNumber("6353388626")).toBe("916353388626");
    expect(toWaNumber("06353388626")).toBe("916353388626");
    expect(buildWhatsAppUrl("Hi", "6353388626")).toBe("https://api.whatsapp.com/send?phone=916353388626&text=Hi");
    expect(buildWhatsAppUrl("🏠", "6353388626")).toBe(
      "https://api.whatsapp.com/send?phone=916353388626&text=%F0%9F%8F%A0"
    );
    expect(formatTelHref("6353388626")).toBe("tel:+916353388626");
  });

  it("formats booking WhatsApp message with requested layout", () => {
    const msg = buildBookingWhatsAppMessage({
      bookingId: "t20V4LBSBoabmzabvDQ6",
      name: "Tedt",
      phone: "9687068018",
      date: "2026-12-26",
      slot: "4:00 PM",
      propertyTitles: ["4 BHK Flat with Kitchen Furniture – Kruti Onella"],
      location: "Kruti Onella, 150 Feet Ring Road",
      caste: "OBC (ONC)",
      charge: 200,
      brokerage: 25000,
      total: 200,
    });

    expect(msg).toBe(
      [
        "🏠 New Property Booking Request",
        "",
        '🆔 Booking ID: "t20V4LBSBoabmzabvDQ6"',
        "",
        "👤 Customer: Tedt",
        "📞 Phone: 9687068018",
        "📅 Visit Date: 26 Dec 2026",
        "⏰ Time Slot: 4:00 PM",
        "",
        "🏢 Property: 4 BHK Flat with Kitchen Furniture – Kruti Onella",
        "📍 Location: Kruti Onella, 150 Feet Ring Road",
        "",
        "👥 Community: OBC (ONC)",
        "",
        "💰 Visit Charge: ₹200",
        "🤝 Brokerage: ₹25,000",
        "💵 Total Payable: ₹200",
        "",
        "Please confirm the booking and arrange the property visit.",
      ].join("\n")
    );
  });

  it("formats multiple selected properties on separate lines", () => {
    const msg = buildBookingWhatsAppMessage({
      bookingId: "1RzJ4dBTkZINmhXv1QaE",
      name: "test",
      phone: "9687068018",
      date: "2026-12-26",
      slot: "8:30 PM",
      propertyTitles: [
        "4 bhk fully luxurious furnished ground floor flat for rent",
        "Fully furnished 4 bhk with parking tenament for rent near SadhuVaswani road",
        "Fully furnished 3 bhk flat for rent on kalavad road",
      ],
      location: "Raiya road / SadhuVaswani Road / Kalavad road",
      caste: "OBC",
      charge: 200,
      brokerage: 65000,
      total: 200,
    });

    expect(msg).toContain(
      [
        "🏢 Property: 4 bhk fully luxurious furnished ground floor flat for rent",
        "🏢 Fully furnished 4 bhk with parking tenament for rent near SadhuVaswani road",
        "🏢 Fully furnished 3 bhk flat for rent on kalavad road",
        "📍 Location: Raiya road / SadhuVaswani Road / Kalavad road",
      ].join("\n")
    );
  });

  it("formats prices, titles, and Cloudinary URLs", () => {
    expect(formatPrice(15000)).toBe("₹15,000");
    expect(formatPrice(2500000)).toBe("₹25.00 Lac");
    expect(toTitleCase("2 bhk sami-furnished bunglow")).toBe("2 BHK Semi-Furnished Bungalow");
    expect(
      getOptimizedCloudinaryUrl("https://res.cloudinary.com/demo/image/upload/v1/pic.jpg", 640)
    ).toBe("https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_640/v1/pic.jpg");
  });

  it("validates phone numbers and emails", () => {
    expect(isValidPhone("6353388626")).toBe(true);
    expect(isValidPhone("12345")).toBe(false);
    expect(isValidEmail("user@example.com")).toBe(true);
    expect(isValidEmail("invalid-email")).toBe(false);
  });

  it("resolves API base URL safely to same-origin /api in local/LAN environments", () => {
    expect(resolveApiBaseUrl()).toBe("/api");
  });
});
