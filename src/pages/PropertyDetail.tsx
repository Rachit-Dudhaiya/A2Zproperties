import { useEffect, useMemo } from "react";
import { useParams, Link, useLocation } from "react-router-dom";
import { ArrowLeft, MapPin, Phone, CheckCircle2, Clock, Instagram, MessageSquare, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  formatPrice,
  VISIT_CHARGE,
  MAIN_PHONE,
  MAIN_PHONE_DISPLAY,
  SECONDARY_PHONE,
  SECONDARY_PHONE_DISPLAY,
  OFFICE_HOURS,
  toTitleCase,
  cleanListingText,
} from "@/lib/data";
import { getCloudinaryVariant } from "@/lib/images";
import { buildWhatsAppUrl, formatTelHref } from "@/lib/whatsapp";
import {
  getPropertyAvailabilityLabel,
  getPropertyImages,
  getPropertyVisitChargeConfig,
  getSimilarProperties,
  getWalkthroughUrl,
  isPropertyUnavailable,
} from "@/lib/properties";
import { useProperty } from "@/hooks/useProperties";
import PropertyDetailSkeleton from "@/components/PropertyDetailSkeleton";
import { motion } from "framer-motion";
import PropertyCard from "@/components/PropertyCard";
import PropertyGallery from "@/components/PropertyGallery";
import SEO from "@/components/SEO";

const PropertyDetail = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const { property, allProperties, isLoading: loading } = useProperty(id);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  useEffect(() => {
    if (location.hash === "#booking") {
      setTimeout(() => {
        const el = document.getElementById("booking");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 200);
    }
  }, [location.hash]);

  const images = useMemo(() => getPropertyImages(property), [property]);
  const similarProperties = useMemo(
    () => getSimilarProperties(property, allProperties, 3),
    [property, allProperties]
  );

  const displayValue = (value: unknown) => {
    if (value === null || value === undefined || value === "" || value === "-") return "Not provided";
    return String(value);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <PropertyDetailSkeleton />
        <Footer />
      </div>
    );
  }

  if (!property) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-20 text-center">
          <h1 className="text-2xl font-display font-bold">Property Not Found</h1>
          <Link to="/properties">
            <Button className="mt-4 font-body">Back to Properties</Button>
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const unavailable = isPropertyUnavailable(property);
  const availabilityLabel = getPropertyAvailabilityLabel(property);
  const walkthroughUrl = getWalkthroughUrl(property);
  const lastVerifiedRaw = property.last_verified || null;

  const detailItems: { label: string; value: string }[] = [
    { label: "Type", value: displayValue(property.type) },
    { label: "Availability", value: availabilityLabel },
    ...(lastVerifiedRaw ? [{ label: "Last Verified", value: String(lastVerifiedRaw) }] : []),
    {
      label: "Super Built-up area sqft",
      value: displayValue(property.super_builtup ?? property.superBuiltup ?? property.area),
    },
    { label: "Furnishing", value: displayValue(property.furnishing ?? property.furnished) },
    { label: "Listed By", value: displayValue(property.listed_by ?? property.listedBy ?? "ATOZ PROPERTIES") },
    { label: "Carpet area sqft", value: displayValue(property.carpet_area ?? property.carpetArea ?? property.area) },
    {
      label: "Maintenance (Monthly)",
      value: displayValue(property.maintenance ?? property.maintenance_monthly ?? property.maintenanceMonthly),
    },
    { label: "Floor No", value: displayValue(property.floor_no ?? property.floorNo ?? property.floor) },
    { label: "Bedrooms", value: displayValue(property.bedrooms ?? property.bhk) },
    { label: "Bathrooms", value: displayValue(property.bathrooms) },
    { label: "Project Status", value: displayValue(property.project_status ?? property.projectStatus) },
    { label: "Facing", value: displayValue(property.facing) },
    { label: "Car Parking", value: displayValue(property.car_parking ?? property.carParking) },
    { label: "Total Floors", value: displayValue(property.total_floors ?? property.totalFloors) },
  ];

  const bhkStr = property.bedrooms ? `${property.bedrooms} BHK` : cleanListingText(property.type || "Property");
  const areaStr = cleanListingText(property.location || property.address || "Rajkot");
  const rentStr = property.price ? Number(property.price).toLocaleString("en-IN") : "";
  const rawFurnishing = property.furnishing && property.furnishing !== "-" ? property.furnishing : property.furnished;
  const furnishingStr = rawFurnishing && rawFurnishing !== "-" ? toTitleCase(String(rawFurnishing)) : "Not provided";
  const typeStr = property.type || "Property";
  const rawCarpet = property.carpet_area || property.carpetArea || property.area;
  const carpetStr = rawCarpet ? `${rawCarpet} sqft` : "Not provided";
  const rawFloor = property.floor_no ?? property.floorNo ?? property.floor;
  const floorStr = rawFloor !== null && rawFloor !== undefined && rawFloor !== "" ? String(rawFloor) : "Not provided";

  const rawDeposit = property.deposit ?? property.security_deposit;
  const depositStr =
    rawDeposit !== null && rawDeposit !== undefined && rawDeposit !== ""
      ? Number.isFinite(Number(rawDeposit))
        ? formatPrice(Number(rawDeposit))
        : String(rawDeposit)
      : "Not provided";
  const brokerageStr = property.brokerage ? String(property.brokerage) : "Not provided";

  const pageTitle = `${bhkStr} for Rent in ${areaStr}, Rajkot${rentStr ? ` – ₹${rentStr}/month` : ""} | A TO Z`;
  const pageDesc = `${bhkStr}${rawFurnishing && rawFurnishing !== "-" ? ` ${rawFurnishing}` : ""} ${typeStr} at ${areaStr}, Rajkot.${rawCarpet ? ` ${rawCarpet} sq ft,` : ""}${rentStr ? ` ₹${rentStr}/month.` : ""} Call/WhatsApp for a site visit.`;
  const pageH1 = `${bhkStr}${rawFurnishing && rawFurnishing !== "-" ? ` ${toTitleCase(String(rawFurnishing))}` : ""} ${toTitleCase(typeStr)} – ${toTitleCase(areaStr)}, Rajkot`;

  const primaryImage =
    images.length > 0 ? getCloudinaryVariant(images[0], 1200) : "https://www.atozproperties.co.in/og-image.jpg";

  const listingJsonLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: toTitleCase(property.title || pageH1),
    url: `https://www.atozproperties.co.in/property/${property.id}`,
    image: primaryImage,
    datePosted: property.createdAt?.seconds
      ? new Date(property.createdAt.seconds * 1000).toISOString()
      : new Date().toISOString(),
    offers: {
      "@type": "Offer",
      price: Number(property.price || 0),
      priceCurrency: "INR",
      availability: unavailable ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      businessFunction: "http://purl.org/goodrelations/v1#LeaseOut",
    },
  };

  const waHref = buildWhatsAppUrl(
    `Hello A TO Z Properties, I am interested in viewing: ${toTitleCase(property.title)} (ID: ${property.id})`
  );

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title={pageTitle}
        description={pageDesc}
        canonical={`https://www.atozproperties.co.in/property/${property.id}`}
        ogTitle={pageTitle}
        ogDescription={pageDesc}
        ogImage={primaryImage}
        jsonLd={listingJsonLd}
      />
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <Link
          to="/properties"
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground font-body text-sm mb-6"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Properties
        </Link>

        {unavailable && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 flex items-center gap-3 text-rose-800 dark:text-rose-200 text-sm">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <div>
              <strong>{availabilityLabel}:</strong> This property is no longer marked as available for new visits. Contact us or browse similar available listings below.
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <PropertyGallery
                images={images}
                title={toTitleCase(property.title)}
                status={unavailable ? availabilityLabel : cleanListingText(property.status || "")}
                type={cleanListingText(property.type || "")}
              />

              <div className="mt-6">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono uppercase tracking-widest text-accent font-semibold">
                        {cleanListingText(property.type || "")} • {cleanListingText(property.status || "")}
                      </span>
                      <Badge
                        variant="outline"
                        className={
                          unavailable
                            ? "border-rose-300 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
                            : "border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                        }
                      >
                        {availabilityLabel}
                      </Badge>
                      {lastVerifiedRaw && (
                        <span className="text-[11px] font-mono text-muted-foreground">
                          Verified: {lastVerifiedRaw}
                        </span>
                      )}
                    </div>

                    <h1 className="text-2xl sm:text-3xl md:text-4xl font-display font-bold text-foreground mt-1">
                      {pageH1}
                    </h1>
                    <div className="text-sm font-body text-muted-foreground mt-0.5">
                      Listing Title: {toTitleCase(property.title)}
                    </div>
                    {(property.location || property.address) && (
                      <div className="flex items-center gap-2 mt-2 text-muted-foreground font-body text-sm sm:text-base">
                        <MapPin className="h-4 w-4 text-accent shrink-0" /> {areaStr}
                      </div>
                    )}

                    {walkthroughUrl && (
                      <div className="mt-3">
                        <a
                          href={walkthroughUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r from-pink-500/10 via-purple-500/10 to-indigo-500/10 text-pink-600 dark:text-pink-400 border border-pink-500/30 hover:border-pink-500/60 hover:scale-[1.02] active:scale-95 transition-all shadow-xs"
                          title="Watch Property Walkthrough on Instagram"
                        >
                          <Instagram className="h-4 w-4 text-pink-500" />
                          <span>View Walkthrough Video (Instagram Reel)</span>
                        </a>
                      </div>
                    )}
                  </div>
                  <div className="text-left md:text-right">
                    <div className="text-2xl sm:text-3xl md:text-4xl font-display font-bold text-accent">
                      {formatPrice(Number(property.price || 0))}
                      {property.status === "For Rent" && (
                        <span className="text-sm font-body text-muted-foreground ml-1">/month</span>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground font-mono uppercase tracking-wider">
                      Verified Listing
                    </span>
                  </div>
                </div>

                {/* Key Rental Facts & Pricing Details (Only shown reliably; unknown -> "Not provided") */}
                <div className="mt-6 p-5 rounded-2xl bg-card border border-border/80 shadow-xs">
                  <div className="text-xs font-mono font-semibold uppercase tracking-wider text-accent mb-3">
                    Key Rental Facts &amp; Pricing Details
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 text-left">
                    <div className="p-2.5 rounded-xl bg-muted/50 border border-border/50">
                      <div className="text-[11px] text-muted-foreground font-body">Monthly Rent / Price</div>
                      <div className="text-sm font-display font-bold text-accent mt-0.5">
                        {property.price ? formatPrice(Number(property.price)) : "Not provided"}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-muted/50 border border-border/50">
                      <div className="text-[11px] text-muted-foreground font-body">Security Deposit</div>
                      <div className="text-sm font-display font-bold text-foreground mt-0.5">{depositStr}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-muted/50 border border-border/50">
                      <div className="text-[11px] text-muted-foreground font-body">Brokerage</div>
                      <div className="text-sm font-display font-bold text-foreground mt-0.5">{brokerageStr}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-muted/50 border border-border/50">
                      <div className="text-[11px] text-muted-foreground font-body">Carpet Area</div>
                      <div className="text-sm font-display font-bold text-foreground mt-0.5">{carpetStr}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-muted/50 border border-border/50">
                      <div className="text-[11px] text-muted-foreground font-body">Furnishing</div>
                      <div className="text-sm font-display font-bold text-foreground mt-0.5">{furnishingStr}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-muted/50 border border-border/50">
                      <div className="text-[11px] text-muted-foreground font-body">Floor</div>
                      <div className="text-sm font-display font-bold text-foreground mt-0.5">{floorStr}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-muted/50 border border-border/50 col-span-2 sm:col-span-1">
                      <div className="text-[11px] text-muted-foreground font-body">Exact Locality</div>
                      <div className="text-sm font-display font-bold text-foreground mt-0.5 truncate">{areaStr}</div>
                    </div>
                  </div>
                </div>

                {/* Detailed Specifications Table */}
                <div className="mt-8 bg-card rounded-2xl p-6 border border-border shadow-card">
                  <h3 className="text-xl font-display font-bold text-foreground mb-4">
                    Property Specifications
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-sm font-body">
                    {detailItems.map((item) => (
                      <div key={item.label} className="flex items-center justify-between py-2 border-b border-border/60">
                        <span className="text-muted-foreground">{item.label}</span>
                        <span className="font-semibold text-foreground text-right">{item.value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Description */}
                {property.description && (
                  <div className="mt-8 bg-card rounded-2xl p-6 border border-border shadow-card">
                    <h3 className="text-xl font-display font-bold text-foreground mb-3">About This Property</h3>
                    <p className="text-muted-foreground font-body leading-relaxed whitespace-pre-line text-sm sm:text-base">
                      {property.description}
                    </p>
                  </div>
                )}

                {/* Features & Amenities */}
                {property.features && property.features.length > 0 && (
                  <div className="mt-8 bg-card rounded-2xl p-6 border border-border shadow-card">
                    <h3 className="text-xl font-display font-bold text-foreground mb-4">Features &amp; Amenities</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {property.features.map((f: string) => (
                        <div
                          key={f}
                          className="flex items-center gap-2 p-2.5 rounded-xl bg-muted/50 border border-border/50 text-foreground text-sm font-body"
                        >
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span className="truncate">{f}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>

          {/* Sticky Agent & Booking Sidebar */}
          <div>
            <motion.div
              id="booking"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 }}
              className="bg-card rounded-2xl p-6 border border-border shadow-card sticky top-24 space-y-6"
            >
              <div className="flex items-center gap-3.5 pb-4 border-b border-border">
                <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center font-display font-bold text-primary text-lg">
                  AZ
                </div>
                <div>
                  <h4 className="font-display font-bold text-base text-card-foreground">A TO Z Properties</h4>
                  <p className="text-xs text-muted-foreground font-mono">Official Advisory Desk • Rajkot</p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-muted/60 border border-border space-y-1.5">
                {(() => {
                  const visitConfig = getPropertyVisitChargeConfig(property);
                  return (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          {visitConfig.hasCustomCharge ? "Site Visit Charge" : "First Site Visit"}
                        </span>
                        <span className="font-display font-bold text-lg text-foreground">
                          {visitConfig.hasCustomCharge
                            ? visitConfig.amount === 0
                              ? "FREE"
                              : `₹${visitConfig.amount}`
                            : "FREE"}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-snug">
                        {visitConfig.hasCustomCharge
                          ? visitConfig.description
                          : `Your first site booking is free (₹${VISIT_CHARGE} thereafter). ${visitConfig.description}`}
                      </p>
                    </>
                  );
                })()}
              </div>

              <div className="space-y-3">
                {unavailable ? (
                  <Button disabled className="w-full h-12 rounded-full font-bold text-sm sm:text-base">
                    {availabilityLabel} — Not Bookable
                  </Button>
                ) : (
                  <Link
                    to={
                      (() => {
                        try {
                          return typeof window !== "undefined" && window.localStorage?.getItem?.("a2z_auth_user")
                            ? `/book?propertyId=${encodeURIComponent(property.id)}`
                            : `/auth?redirect=${encodeURIComponent(`/book?propertyId=${property.id}`)}`;
                        } catch {
                          return `/auth?redirect=${encodeURIComponent(`/book?propertyId=${property.id}`)}`;
                        }
                      })()
                    }
                    className="block"
                  >
                    <Button className="w-full h-12 bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold shadow-md hover:shadow-xl rounded-full border border-amber-300/80 transition-all duration-300 hover:scale-[1.02] active:scale-95 text-sm sm:text-base flex items-center justify-center cursor-pointer">
                      Book Site Visit
                    </Button>
                  </Link>
                )}

                <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-sm space-y-3.5 text-xs font-body">
                  <div className="flex items-center justify-between pb-2.5 border-b border-border/60">
                    <div className="flex items-center gap-2">
                      <div className="relative">
                        <div className="w-8 h-8 rounded-full bg-accent/15 text-accent flex items-center justify-center font-bold text-xs">
                          <Phone className="h-4 w-4" />
                        </div>
                        <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-card" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-foreground leading-tight">A TO Z Broker Desk</h4>
                        <p className="text-[11px] text-muted-foreground">Rajkot Rental Specialists</p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                      ● Active
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground font-medium text-xs">Primary Contact:</span>
                      <a
                        href={formatTelHref(MAIN_PHONE)}
                        className="text-base font-bold font-mono tracking-tight text-foreground hover:text-accent transition-colors"
                      >
                        +91 {MAIN_PHONE_DISPLAY}
                      </a>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={formatTelHref(MAIN_PHONE)}
                        className="h-9 px-3 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 font-semibold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 shadow-xs"
                      >
                        <Phone className="h-3.5 w-3.5 text-accent" /> Call Now
                      </a>
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-9 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 shadow-xs"
                      >
                        <MessageSquare className="h-3.5 w-3.5" /> WhatsApp
                      </a>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-border/60 flex items-center justify-between">
                    <div>
                      <p className="text-[11px] text-muted-foreground">Alternate Line:</p>
                      <a
                        href={formatTelHref(SECONDARY_PHONE)}
                        className="text-sm font-semibold font-mono tracking-tight text-foreground hover:text-accent transition-colors"
                      >
                        +91 {SECONDARY_PHONE_DISPLAY}
                      </a>
                    </div>
                    <a
                      href={formatTelHref(SECONDARY_PHONE)}
                      className="h-8 px-3 rounded-lg bg-muted hover:bg-muted/80 text-foreground font-semibold text-xs flex items-center gap-1.5 border border-border/80 transition-all active:scale-95"
                    >
                      <Phone className="h-3.5 w-3.5 text-accent" /> Call
                    </a>
                  </div>

                  <div className="pt-2 border-t border-border/60 text-center text-[11px] text-muted-foreground flex items-center justify-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-accent shrink-0" />
                    <span>Office Hours: {OFFICE_HOURS}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        {similarProperties.length > 0 && (
          <section className="mt-16 pt-12 border-t border-border">
            <div className="flex items-center justify-between mb-8">
              <div>
                <span className="text-xs font-mono uppercase tracking-widest text-accent font-semibold">
                  Matching Category
                </span>
                <h2 className="text-2xl sm:text-3xl font-display font-bold text-foreground mt-1">
                  Similar Verified {property?.type ? `${property.type}s` : "Properties"}
                </h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Showing verified {property?.type || "properties"} available across Rajkot
                </p>
              </div>
              <Link to={`/properties?type=${encodeURIComponent(property?.type || "")}`}>
                <Button variant="outline" size="sm" className="hidden sm:inline-flex">
                  Explore All {property?.type ? `${property.type}s` : "Properties"}
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {similarProperties.map((similar, i) => (
                <PropertyCard key={similar.id} property={similar} index={i} />
              ))}
            </div>
          </section>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default PropertyDetail;
