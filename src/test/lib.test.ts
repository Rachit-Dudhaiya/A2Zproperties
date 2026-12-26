import { describe, it, expect } from "vitest";
import {
  getPropertyImages,
  isPropertyUnavailable,
  getPropertyAvailabilityLabel,
  matchesPropertyFilters,
  sortProperties,
  getSimilarProperties,
  getAreaLandingUrl,
} from "@/lib/properties";
import { parseIstSlotDateTime, isSlotPast, generateGoogleCalendarUrl } from "@/lib/calendar";
import { buildWhatsAppUrl, formatTelHref, toWaNumber } from "@/lib/whatsapp";
import { formatPrice, toTitleCase, getOptimizedCloudinaryUrl } from "@/lib/data";
import { resolveApiBaseUrl } from "@/lib/notifications";
import { isValidPhone, isValidEmail } from "@/lib/validation";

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
    expect(buildWhatsAppUrl("Hi", "6353388626")).toBe("https://wa.me/916353388626?text=Hi");
    expect(formatTelHref("6353388626")).toBe("tel:+916353388626");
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
