import { useState, useEffect, useMemo, useDeferredValue, useRef } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  Search,
  SlidersHorizontal,
  RotateCcw,
  Building,
  ArrowUpDown,
  Filter,
  MapPin,
  ChevronRight,
  ChevronLeft,
  Check,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PropertyCard from "@/components/PropertyCard";
import SkeletonCard from "@/components/SkeletonCard";
import SEO from "@/components/SEO";
import { VISIT_CHARGE } from "@/lib/data";
import { matchesPropertyFilters, sortProperties } from "@/lib/properties";
import { useProperties } from "@/hooks/useProperties";

const Properties = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: allProperties = [], isLoading: loading } = useProperties();

  const [search, setSearch] = useState(searchParams.get("search") || searchParams.get("q") || "");
  const [typeFilter, setTypeFilter] = useState(searchParams.get("type") || "all");
  const [locationFilter, setLocationFilter] = useState(searchParams.get("location") || "all");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "all");
  const [budgetFilter, setBudgetFilter] = useState(searchParams.get("budget") || "all");
  const [bhkFilter, setBhkFilter] = useState(searchParams.get("bhk") || "all");
  const [furnishingFilter, setFurnishingFilter] = useState(searchParams.get("furnishing") || "all");
  const [availabilityFilter, setAvailabilityFilter] = useState(searchParams.get("availability") || "all");
  const [sortBy, setSortBy] = useState(searchParams.get("sort") || "featured");
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [mobileLocationPickerOpen, setMobileLocationPickerOpen] = useState(false);
  const [locationQuery, setLocationQuery] = useState("");
  const mobileSheetRef = useRef<HTMLDivElement | null>(null);
  const deferredSearch = useDeferredValue(search);

  // Sync URL search params if navigated from outside (e.g. Hero Search or 404 search)
  useEffect(() => {
    const urlSearch = searchParams.get("search") ?? searchParams.get("q");
    const urlType = searchParams.get("type");
    const urlLocation = searchParams.get("location");
    const urlStatus = searchParams.get("status");
    const urlBudget = searchParams.get("budget");
    const urlBhk = searchParams.get("bhk");
    const urlFurnishing = searchParams.get("furnishing");
    const urlAvailability = searchParams.get("availability");
    const urlSort = searchParams.get("sort");

    if (urlSearch !== null) setSearch(urlSearch);
    if (urlType !== null) setTypeFilter(urlType);
    if (urlLocation !== null) setLocationFilter(urlLocation);
    if (urlStatus !== null) setStatusFilter(urlStatus);
    if (urlBudget !== null) setBudgetFilter(urlBudget);
    if (urlBhk !== null) setBhkFilter(urlBhk);
    if (urlFurnishing !== null) setFurnishingFilter(urlFurnishing);
    if (urlAvailability !== null) setAvailabilityFilter(urlAvailability);
    if (urlSort !== null) setSortBy(urlSort);
  }, [searchParams]);

  // Keep shareable URL query parameters in sync with active filters
  useEffect(() => {
    const params = new URLSearchParams();
    if (deferredSearch.trim()) params.set("search", deferredSearch.trim());
    if (typeFilter !== "all") params.set("type", typeFilter);
    if (locationFilter !== "all") params.set("location", locationFilter);
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (budgetFilter !== "all") params.set("budget", budgetFilter);
    if (bhkFilter !== "all") params.set("bhk", bhkFilter);
    if (furnishingFilter !== "all") params.set("furnishing", furnishingFilter);
    if (availabilityFilter !== "all") params.set("availability", availabilityFilter);
    if (sortBy !== "featured") params.set("sort", sortBy);

    const nextStr = params.toString();
    const currStr = searchParams.toString();
    if (nextStr !== currStr) {
      setSearchParams(params, { replace: true });
    }
  }, [
    deferredSearch,
    typeFilter,
    locationFilter,
    statusFilter,
    budgetFilter,
    bhkFilter,
    furnishingFilter,
    availabilityFilter,
    sortBy,
    searchParams,
    setSearchParams,
  ]);

  const locationOptions = useMemo(() => {
    const uniq = new Set<string>();
    allProperties.forEach((p) => {
      const loc = (p?.location || "").toString().trim();
      if (loc) uniq.add(loc);
    });
    return Array.from(uniq).sort((a, b) => a.localeCompare(b));
  }, [allProperties]);

  const filteredLocationOptions = useMemo(() => {
    const q = locationQuery.trim().toLowerCase();
    if (!q) return locationOptions;
    return locationOptions.filter((loc) => loc.toLowerCase().includes(q));
  }, [locationOptions, locationQuery]);

  const resetAllFilters = () => {
    setSearch("");
    setTypeFilter("all");
    setLocationFilter("all");
    setStatusFilter("all");
    setBudgetFilter("all");
    setBhkFilter("all");
    setFurnishingFilter("all");
    setAvailabilityFilter("all");
    setSortBy("featured");
    setSearchParams({}, { replace: true });
  };

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (search.trim()) count++;
    if (typeFilter !== "all") count++;
    if (locationFilter !== "all") count++;
    if (statusFilter !== "all") count++;
    if (budgetFilter !== "all") count++;
    if (bhkFilter !== "all") count++;
    if (furnishingFilter !== "all") count++;
    if (availabilityFilter !== "all") count++;
    return count;
  }, [search, typeFilter, locationFilter, statusFilter, budgetFilter, bhkFilter, furnishingFilter, availabilityFilter]);

  const filtered = useMemo(() => {
    const matched = allProperties.filter((p) =>
      matchesPropertyFilters(p, {
        search: deferredSearch,
        type: typeFilter,
        location: locationFilter,
        status: statusFilter,
        budget: budgetFilter,
        bhk: bhkFilter,
        furnishing: furnishingFilter,
        availability: availabilityFilter,
      })
    );
    return sortProperties(matched, sortBy);
  }, [
    allProperties,
    deferredSearch,
    typeFilter,
    locationFilter,
    statusFilter,
    budgetFilter,
    bhkFilter,
    furnishingFilter,
    availabilityFilter,
    sortBy,
  ]);

  const filterControls = (isMobileDrawer = false) => {
    const selectContainer = isMobileDrawer ? mobileSheetRef.current : undefined;
    return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Keyword / Society
        </label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="e.g. 3 BHK, Garden View..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`pl-9 text-sm ${isMobileDrawer ? "h-11" : "h-10"}`}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Listing Type
        </label>
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-muted/60 rounded-xl">
          {[
            { value: "all", label: "All" },
            { value: "rent", label: "For Rent" },
            { value: "sale", label: "For Sale" },
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`rounded-lg text-xs font-semibold transition-all ${isMobileDrawer ? "py-2" : "py-1.5 px-2"} ${
                statusFilter === tab.value
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Category
        </label>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className={`text-sm ${isMobileDrawer ? "h-11" : "h-10"}`}>
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent container={selectContainer}>
            <SelectItem value="all">All Categories</SelectItem>
            <SelectItem value="residential">Residential Flats / Homes</SelectItem>
            <SelectItem value="bungalow">Bungalows &amp; Villas</SelectItem>
            <SelectItem value="commercial">Commercial Shops</SelectItem>
            <SelectItem value="office">Corporate Offices</SelectItem>
            <SelectItem value="land">Plots &amp; Land</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Zone / Area
        </label>
        {isMobileDrawer ? (
          <button
            type="button"
            onClick={() => setMobileLocationPickerOpen(true)}
            className="flex h-11 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm text-left hover:bg-muted/40 transition-colors"
            aria-label="Choose Zone or Area"
          >
            <span className="flex items-center gap-2 min-w-0">
              <MapPin className="h-4 w-4 text-accent shrink-0" />
              <span className="truncate">
                {locationFilter === "all"
                  ? `All Neighborhoods (${locationOptions.length})`
                  : locationFilter}
              </span>
            </span>
            <ChevronRight className="h-4 w-4 opacity-60 shrink-0" />
          </button>
        ) : (
          <Select value={locationFilter} onValueChange={setLocationFilter}>
            <SelectTrigger className="text-sm h-10">
              <SelectValue placeholder="All Neighborhoods" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Neighborhoods</SelectItem>
              {locationOptions.map((loc) => (
                <SelectItem key={loc} value={loc}>
                  {loc}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Budget Ceiling
        </label>
        <Select value={budgetFilter} onValueChange={setBudgetFilter}>
          <SelectTrigger className={`text-sm ${isMobileDrawer ? "h-11" : "h-10"}`}>
            <SelectValue placeholder="Any Price" />
          </SelectTrigger>
          <SelectContent container={selectContainer}>
            <SelectItem value="all">Any Price</SelectItem>
            <SelectItem value="under-15000">Under ₹15,000 / mo</SelectItem>
            <SelectItem value="15000-30000">₹15,000 – ₹30,000 / mo</SelectItem>
            <SelectItem value="30000-60000">₹30,000 – ₹60,000 / mo</SelectItem>
            <SelectItem value="above-60000">₹60,000+ / mo</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            BHK
          </label>
          <Select value={bhkFilter} onValueChange={setBhkFilter}>
            <SelectTrigger className={`text-sm ${isMobileDrawer ? "h-11" : "h-10"}`}>
              <SelectValue placeholder="Any" />
            </SelectTrigger>
            <SelectContent container={selectContainer}>
              <SelectItem value="all">Any</SelectItem>
              <SelectItem value="1">1 BHK</SelectItem>
              <SelectItem value="2">2 BHK</SelectItem>
              <SelectItem value="3">3 BHK</SelectItem>
              <SelectItem value="4+">4+ BHK</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Furnishing
          </label>
          <Select value={furnishingFilter} onValueChange={setFurnishingFilter}>
            <SelectTrigger className={`text-sm ${isMobileDrawer ? "h-11" : "h-10"}`}>
              <SelectValue placeholder="Any" />
            </SelectTrigger>
            <SelectContent container={selectContainer}>
              <SelectItem value="all">Any</SelectItem>
              <SelectItem value="furnished">Furnished</SelectItem>
              <SelectItem value="semi-furnished">Semi-Furnished</SelectItem>
              <SelectItem value="unfurnished">Unfurnished</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Availability
        </label>
        <Select value={availabilityFilter} onValueChange={setAvailabilityFilter}>
          <SelectTrigger className={`text-sm ${isMobileDrawer ? "h-11" : "h-10"}`}>
            <SelectValue placeholder="All Listings" />
          </SelectTrigger>
          <SelectContent container={selectContainer}>
            <SelectItem value="all">All Listings</SelectItem>
            <SelectItem value="available">Available Now Only</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
    );
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <SEO
        title="All Rental Properties in Rajkot | A TO Z Properties"
        description="Browse thoroughly inspected flats, bungalows, and commercial units available for immediate rent in Rajkot. Assisted site visits for ₹200. WhatsApp 63533 88626."
        canonical="https://www.atozproperties.co.in/properties"
      />
      <Navbar />

      <section className="bg-primary/95 dark:bg-card border-b border-primary-foreground/10 text-primary-foreground py-10">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-3xl">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-display font-bold text-white tracking-tight">
              Verified Properties for Rent in <span className="text-gradient-gold">Rajkot</span>
            </h1>
            <p className="mt-2 text-white/80 font-body text-sm sm:text-base">
              Browse thoroughly inspected flats, bungalows, and commercial units available for immediate rent in Rajkot.
            </p>
            <div className="mt-5 inline-flex max-w-full items-center gap-2 rounded-full border border-amber-300/50 bg-amber-400/15 px-4 py-2 text-sm font-semibold text-amber-100">
              <span className="shrink-0 rounded-full bg-amber-300 px-2 py-0.5 text-xs font-bold text-stone-950">FREE</span>
              <span>First site booking is free</span>
              <span className="hidden text-xs font-normal text-white/70 sm:inline">₹{VISIT_CHARGE} after your first visit</span>
            </div>
          </div>
        </div>
      </section>

      <div className="container mx-auto max-w-7xl px-4 sm:px-6 py-8 flex-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden h-10 border-border text-foreground font-medium touch-manipulation"
            >
              <Filter className="h-4 w-4 mr-2 text-accent" />
              Filters
              {activeFiltersCount > 0 && (
                <span className="ml-2 w-5 h-5 rounded-full bg-accent text-accent-foreground text-xs flex items-center justify-center font-bold">
                  {activeFiltersCount}
                </span>
              )}
            </Button>

            <div className="text-sm text-muted-foreground font-body">
              {loading ? (
                "Scanning catalog..."
              ) : (
                <span>
                  Showing <strong className="text-foreground">{filtered.length}</strong> of{" "}
                  {allProperties.length} properties
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider hidden sm:inline">
              Sort by:
            </span>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-[180px] h-10 font-body text-xs sm:text-sm">
                <ArrowUpDown className="h-3.5 w-3.5 mr-1.5 text-accent" />
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="featured">Featured First</SelectItem>
                <SelectItem value="price_asc">Price: Low to High</SelectItem>
                <SelectItem value="price_desc">Price: High to Low</SelectItem>
                <SelectItem value="newest">Recently Listed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <aside className="hidden lg:block lg:col-span-3 sticky top-24 space-y-5 bg-card rounded-2xl p-6 border border-border shadow-card">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2 font-display font-bold text-base text-foreground">
                <SlidersHorizontal className="h-4 w-4 text-accent" />
                <span>Refine Search</span>
              </div>
              {activeFiltersCount > 0 && (
                <button
                  onClick={resetAllFilters}
                  className="text-xs text-accent hover:underline flex items-center gap-1 font-medium"
                >
                  <RotateCcw className="h-3 w-3" /> Reset
                </button>
              )}
            </div>

            {filterControls(false)}
          </aside>

          <main className="lg:col-span-9">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <SkeletonCard key={i} />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="bg-card rounded-2xl p-12 text-center border border-border shadow-card max-w-lg mx-auto">
                <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4 text-muted-foreground">
                  <Building className="h-8 w-8" />
                </div>
                <h3 className="font-display font-bold text-xl text-card-foreground">
                  No Properties Match Your Criteria
                </h3>
                <p className="mt-2 text-sm text-muted-foreground font-body leading-relaxed">
                  We couldn&apos;t find any listings matching these exact filters. Try broadening your location or budget ceiling, or post an inquiry and our team will find it off-market.
                </p>
                <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
                  <Button variant="outline" onClick={resetAllFilters} className="w-full sm:w-auto">
                    <RotateCcw className="h-4 w-4 mr-2" /> Reset Filters
                  </Button>
                  <Link to="/inquiry" className="w-full sm:w-auto">
                    <Button className="w-full sm:w-auto bg-accent text-accent-foreground font-semibold">
                      Post Requirement
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filtered.map((property, i) => (
                  <PropertyCard key={property.id} property={property} index={i} />
                ))}
              </div>
            )}

            <div className="mt-14 pt-10 border-t border-border space-y-8">
              <div>
                <h3 className="font-display font-bold text-lg text-foreground mb-3">
                  Browse Rentals by Property Type
                </h3>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: "Flats for Rent in Rajkot", path: "/flats-for-rent-rajkot" },
                    { label: "2 BHK Flats", path: "/2-bhk-flat-for-rent-rajkot" },
                    { label: "3 BHK Flats", path: "/3-bhk-flat-for-rent-rajkot" },
                    { label: "Furnished Flats", path: "/furnished-flat-for-rent-rajkot" },
                    { label: "Office Spaces", path: "/office-for-rent-rajkot" },
                    { label: "Shops & Showrooms", path: "/shop-for-rent-rajkot" },
                    { label: "Bungalows & Tenements", path: "/bungalow-for-rent-rajkot" },
                  ].map((item) => (
                    <Link
                      key={item.path}
                      to={item.path}
                      className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-muted hover:bg-accent hover:text-accent-foreground border border-border transition-colors"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-display font-bold text-lg text-foreground mb-3">
                  Browse Rentals by Top Rajkot Corridors
                </h3>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: "Mavdi", path: "/rent-mavdi" },
                    { label: "150 Feet Ring Road", path: "/rent-150-feet-ring-road" },
                    { label: "Goverdhan Chowk", path: "/rent-goverdhan-chowk" },
                    { label: "Nana Mava", path: "/rent-nana-mava" },
                    { label: "Race Course", path: "/rent-race-course" },
                    { label: "Kalawad Road", path: "/rent-kalawad-road" },
                    { label: "University Road", path: "/rent-university-road" },
                    { label: "Raiya Road", path: "/rent-raiya-road" },
                    { label: "Amin Marg", path: "/rent-amin-marg" },
                  ].map((item) => (
                    <Link
                      key={item.path}
                      to={item.path}
                      className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-muted hover:bg-accent hover:text-accent-foreground border border-border transition-colors"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>

      <Sheet
        open={mobileFilterOpen}
        onOpenChange={(open) => {
          setMobileFilterOpen(open);
          if (!open) {
            setMobileLocationPickerOpen(false);
            setLocationQuery("");
          }
        }}
      >
        <SheetContent
          ref={mobileSheetRef}
          side="bottom"
          className="lg:hidden rounded-t-3xl p-0 max-h-[85dvh] flex flex-col border-t border-border shadow-2xl"
        >
          <SheetHeader className="px-6 pt-5 pb-3 border-b border-border text-left shrink-0">
            <SheetTitle className="font-display font-bold text-lg text-foreground flex items-center gap-2">
              {mobileLocationPickerOpen ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileLocationPickerOpen(false);
                    setLocationQuery("");
                  }}
                  className="inline-flex items-center gap-1.5 hover:text-accent transition-colors"
                >
                  <ChevronLeft className="h-5 w-5 text-accent" />
                  <span>Select Zone / Area ({locationOptions.length})</span>
                </button>
              ) : (
                <>
                  <SlidersHorizontal className="h-5 w-5 text-accent" />
                  <span>Filter Properties</span>
                </>
              )}
            </SheetTitle>
            <SheetDescription className="sr-only">
              Filter rental and sale properties by keyword, type, location, budget, BHK, furnishing, and availability.
            </SheetDescription>
          </SheetHeader>

          {mobileLocationPickerOpen ? (
            <div className="flex-1 flex flex-col min-h-0">
              <div className="px-6 pt-4 pb-3 border-b border-border shrink-0">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search neighborhood or road..."
                    value={locationQuery}
                    onChange={(e) => setLocationQuery(e.target.value)}
                    className="pl-9 h-11 text-sm"
                  />
                </div>
              </div>

              <div className="px-4 py-2 overflow-y-auto overscroll-contain touch-pan-y flex-1 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setLocationFilter("all");
                    setMobileLocationPickerOpen(false);
                    setLocationQuery("");
                  }}
                  className={`w-full flex items-center justify-between px-3 py-3 rounded-xl text-sm text-left transition-colors ${
                    locationFilter === "all"
                      ? "bg-primary text-primary-foreground font-semibold"
                      : "hover:bg-muted text-foreground"
                  }`}
                >
                  <span>All Neighborhoods ({locationOptions.length})</span>
                  {locationFilter === "all" && <Check className="h-4 w-4 shrink-0" />}
                </button>

                {filteredLocationOptions.map((loc) => {
                  const selected = locationFilter === loc;
                  return (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => {
                        setLocationFilter(loc);
                        setMobileLocationPickerOpen(false);
                        setLocationQuery("");
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-3 rounded-xl text-sm text-left transition-colors ${
                        selected
                          ? "bg-primary text-primary-foreground font-semibold"
                          : "hover:bg-muted text-foreground"
                      }`}
                    >
                      <span className="leading-snug">{loc}</span>
                      {selected && <Check className="h-4 w-4 shrink-0" />}
                    </button>
                  );
                })}

                {filteredLocationOptions.length === 0 && (
                  <div className="py-8 text-center text-sm text-muted-foreground">
                    No matching area found.
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="px-6 py-4 overflow-y-auto overscroll-contain touch-pan-y flex-1">
                {filterControls(true)}
              </div>

              <div className="px-6 py-4 border-t border-border bg-card flex gap-3 shrink-0">
                <Button type="button" variant="outline" onClick={resetAllFilters} className="flex-1 h-11">
                  Reset
                </Button>
                <Button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="flex-1 h-11 bg-accent text-accent-foreground font-semibold"
                >
                  Show ({filtered.length}) Units
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <Footer />
    </div>
  );
};

export default Properties;
