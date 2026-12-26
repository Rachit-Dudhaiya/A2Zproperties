import { Link, useNavigate } from "react-router-dom";
import { MapPin, BedDouble, Bath, Maximize, Calendar, Sparkles, Instagram } from "lucide-react";
import ResponsiveImage from "@/components/ResponsiveImage";
import ImageLightbox from "@/components/ImageLightbox";
import { toLightboxImages } from "@/lib/images";
import { Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext } from "@/components/ui/carousel";
import { formatPrice, toTitleCase, cleanListingText } from "@/lib/data";
import {
  getPropertyAvailabilityLabel,
  getPropertyImages,
  getPropertyVisitChargeConfig,
  getWalkthroughUrl,
  isPropertyUnavailable,
  type PropertyRecord,
} from "@/lib/properties";
import { Button } from "@/components/ui/button";
import React, { useState } from "react";

interface Props {
  property: PropertyRecord;
  index?: number;
}

const PropertyCard = ({ property, index = 0 }: Props) => {
  const navigate = useNavigate();
  const [imgError, setImgError] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);

  const images = getPropertyImages(property);
  const imgSrc = images[0] || null;
  const walkthroughUrl = getWalkthroughUrl(property);
  const unavailable = isPropertyUnavailable(property);
  const availabilityLabel = getPropertyAvailabilityLabel(property);
  const visitChargeConfig = getPropertyVisitChargeConfig(property);

  return (
    <div className="h-full">
      <div className="group h-full flex flex-col">
        <div className="bg-card rounded-2xl overflow-hidden border border-border/80 shadow-card hover:shadow-card-hover transition-all duration-300 group-hover:-translate-y-1.5 flex flex-col h-full focus-within:ring-2 focus-within:ring-accent relative">
          {/* 16:10 Ratio Image Container */}
          <div
            role="button"
            tabIndex={0}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              navigate(`/property/${property.id}`);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                navigate(`/property/${property.id}`);
              }
            }}
            className="group/image relative aspect-[4/3] sm:aspect-[16/10] w-full bg-muted/60 overflow-hidden cursor-pointer select-none"
            aria-label={`Open details for ${toTitleCase(property.title)}`}
            title="Open property details"
          >
            {images.length > 1 ? (
              <div className="h-full" onClick={(e) => e.stopPropagation()}>
                <Carousel className="w-full h-full [&>div]:h-full">
                  <CarouselPrevious
                    onClick={(e) => e.stopPropagation()}
                    className="left-2 opacity-0 group-hover:opacity-100 transition-opacity z-30 h-8 w-8 bg-black/50 text-white border-0 hover:bg-black/70"
                  />
                  <CarouselNext
                    onClick={(e) => e.stopPropagation()}
                    className="right-2 opacity-0 group-hover:opacity-100 transition-opacity z-30 h-8 w-8 bg-black/50 text-white border-0 hover:bg-black/70"
                  />
                  <CarouselContent className="h-full ml-0">
                    {images.map((src: string, i: number) => (
                      <CarouselItem
                        key={`${src}-${i}`}
                        className="group/image pl-0 h-full cursor-pointer"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          navigate(`/property/${property.id}`);
                        }}
                      >
                        <ResponsiveImage
                          src={src}
                          alt={`${toTitleCase(property.title)} view ${i + 1}`}
                          ratio="none"
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          className="w-full h-full"
                          imageClassName="transition-transform duration-700 ease-out group-hover/image:scale-105"
                          loading="lazy"
                          priority={index < 2 && i === 0}
                        />
                      </CarouselItem>
                    ))}
                  </CarouselContent>
                </Carousel>
              </div>
            ) : imgSrc && !imgError ? (
              <ResponsiveImage
                src={imgSrc}
                alt={toTitleCase(property.title)}
                ratio="none"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="w-full h-full"
                imageClassName="transition-transform duration-700 ease-out group-hover/image:scale-105"
                loading="lazy"
                priority={index < 2}
                onError={() => setImgError(true)}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-muted-foreground bg-muted/80">
                <span className="text-xs uppercase tracking-wider font-mono">No photo preview</span>
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/5 to-transparent pointer-events-none" />

            {/* Floating Top Badges */}
            <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 z-20 max-w-[68%]">
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide uppercase shadow-sm border backdrop-blur-md ${
                  unavailable
                    ? "bg-rose-600 text-white border-rose-400/50"
                    : "bg-primary text-primary-foreground border-primary-foreground/20"
                }`}
              >
                {unavailable ? availabilityLabel : cleanListingText(property.status || "")}
              </span>
              {property.type && (
                <span className="px-2.5 py-1 rounded-full text-[11px] font-medium tracking-wide shadow-sm bg-white/85 dark:bg-card/85 text-foreground backdrop-blur-md border border-white/40 dark:border-white/10">
                  {cleanListingText(property.type)}
                </span>
              )}
            </div>

            {Boolean(property.is_featured) && !unavailable && (
              <div className="absolute top-3 right-3 z-20">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide uppercase shadow-sm bg-gradient-to-r from-amber-400 to-amber-500 text-stone-950 border border-amber-300">
                  <Sparkles className="h-3 w-3 fill-current" />
                  Featured
                </span>
              </div>
            )}

            {/* Floating Price Pill Bottom-Left */}
            <div className="absolute bottom-3 left-3 z-20 max-w-[70%]">
              <div className="px-3 py-1 rounded-xl bg-black/70 backdrop-blur-md text-white border border-white/20 shadow-md">
                <span className="font-display font-bold text-base sm:text-lg tracking-tight">
                  {formatPrice(Number(property.price || 0))}
                </span>
                {property.status === "For Rent" && (
                  <span className="text-xs font-normal text-white/80 ml-1">/mo</span>
                )}
              </div>
            </div>

            {/* Floating Expand Trigger Bottom-Right */}
            {images.length > 0 && (
              <div className="absolute bottom-3 right-3 flex items-center gap-1.5 z-20">
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setViewerIndex(0);
                    setViewerOpen(true);
                  }}
                  className="p-1.5 rounded-lg bg-black/60 hover:bg-black/80 text-white backdrop-blur-md border border-white/20 transition-all focus:outline-none focus:ring-2 focus:ring-accent"
                  aria-label="Expand photo viewer"
                  title="View full gallery"
                >
                  <Maximize className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Card Body - Links to Property Details */}
          <Link
            to={`/property/${property.id}`}
            className="p-4 sm:p-5 flex flex-col flex-1 justify-between gap-3 focus:outline-none"
            aria-label={`Open details for ${toTitleCase(property.title)}`}
          >
            <div>
              <h3 className="font-display text-lg font-bold text-card-foreground line-clamp-1 group-hover:text-primary transition-colors">
                {toTitleCase(property.title)}
              </h3>

              {property.location && (
                <div className="flex items-center gap-1.5 mt-1 text-muted-foreground text-xs sm:text-sm font-body line-clamp-1">
                  <MapPin className="h-3.5 w-3.5 text-accent shrink-0" />
                  <span>{cleanListingText(property.location)}</span>
                </div>
              )}
            </div>

            {/* Meta Row: Beds / Baths / Sqft Pills */}
            <div className="flex items-center gap-2 pt-1 border-t border-border/60 text-xs text-muted-foreground font-body">
              {Boolean(property.bedrooms) && (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-muted/60 font-medium">
                  <BedDouble className="h-3.5 w-3.5 text-primary" /> {property.bedrooms} BHK
                </span>
              )}
              {Boolean(property.bathrooms) && (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-muted/60 font-medium">
                  <Bath className="h-3.5 w-3.5 text-primary" /> {property.bathrooms} Bath
                </span>
              )}
              {Boolean(property.area) && (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-muted/60 font-medium ml-auto">
                  {property.area} sqft
                </span>
              )}
            </div>

            {/* Site Visit / Booking Charge Row */}
            <div
              className="flex items-center justify-between gap-2 pt-1.5 border-t border-border/40 text-[11px]"
              title={visitChargeConfig.description}
            >
              <span className="text-muted-foreground font-medium truncate">
                {visitChargeConfig.hasCustomCharge
                  ? visitChargeConfig.description
                  : "Site Visit Charge"}
              </span>
              {visitChargeConfig.hasCustomCharge ? (
                <span
                  className={`shrink-0 px-2 py-0.5 rounded-full font-semibold ${
                    visitChargeConfig.amount === 0
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                  }`}
                >
                  {visitChargeConfig.amount === 0 ? "Free Visit" : `Visit: ₹${visitChargeConfig.amount}`}
                </span>
              ) : (
                <span className="shrink-0 px-2 py-0.5 rounded-full font-semibold bg-muted text-foreground">
                  1st Free · ₹{visitChargeConfig.amount}
                </span>
              )}
            </div>
          </Link>

          {/* Footer Action Row */}
          <div className="px-4 pb-4 pt-1 flex flex-wrap items-center justify-between gap-2 border-t border-border/40">
            {walkthroughUrl ? (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  window.open(walkthroughUrl, "_blank", "noopener,noreferrer");
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-pink-500/10 via-purple-500/10 to-indigo-500/10 text-pink-600 dark:text-pink-400 border border-pink-500/25 hover:from-pink-500/20 hover:border-pink-500/50 hover:scale-[1.02] active:scale-95 transition-all shadow-xs cursor-pointer"
                title="Watch Instagram Walkthrough Reel"
              >
                <Instagram className="h-3.5 w-3.5 text-pink-500 shrink-0" />
                <span>View Walkthrough</span>
              </button>
            ) : (
              <div className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                {unavailable ? availabilityLabel : "Verified Listing"}
              </div>
            )}
            <Button
              size="sm"
              type="button"
              disabled={unavailable}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (unavailable) return;
                const bookingPath = `/book?propertyId=${encodeURIComponent(property.id)}`;
                let hasLocalUser = false;
                try {
                  hasLocalUser = Boolean(
                    typeof window !== "undefined" && window.localStorage?.getItem?.("a2z_auth_user")
                  );
                } catch {
                  hasLocalUser = false;
                }
                if (hasLocalUser) {
                  navigate(bookingPath);
                } else {
                  navigate(`/auth?redirect=${encodeURIComponent(bookingPath)}`);
                }
              }}
              className="h-8 px-3 text-xs bg-accent text-accent-foreground hover:brightness-110 font-semibold shadow-xs shrink-0"
            >
              <Calendar className="h-3 w-3 mr-1" />
              {unavailable ? availabilityLabel : "Book Visit"}
            </Button>
          </div>
        </div>
      </div>

      {viewerOpen && (
        <ImageLightbox
          images={toLightboxImages(images, toTitleCase(property.title))}
          initialIndex={viewerIndex}
          isOpen={viewerOpen}
          onClose={() => setViewerOpen(false)}
          title={toTitleCase(property.title)}
        />
      )}
    </div>
  );
};

export default React.memo(PropertyCard);
