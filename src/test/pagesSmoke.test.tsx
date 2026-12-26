import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import Index from "@/pages/Index";
import Properties from "@/pages/Properties";
import PropertyDetail from "@/pages/PropertyDetail";
import About from "@/pages/About";
import LandingPage from "@/pages/LandingPage";
import BookSlot from "@/pages/BookSlot";
import AddEditProperty from "@/pages/AddEditProperty";
import Dashboard from "@/pages/Dashboard";

vi.mock("@/hooks/useProperties", () => ({
  PROPERTIES_QUERY_KEY: ["properties"],
  useProperties: () => ({
    data: [
      {
        id: "prop-1",
        title: "2 BHK Flat in Mavdi",
        type: "Flat",
        status: "For Rent",
        price: 14000,
        location: "Mavdi",
        is_featured: true,
        images: ["https://res.cloudinary.com/demo/image/upload/v1/sample.jpg"],
      },
    ],
    isLoading: false,
  }),
  useProperty: () => ({
    property: {
      id: "prop-1",
      title: "2 BHK Flat in Mavdi",
      type: "Flat",
      status: "For Rent",
      price: 14000,
      location: "Mavdi",
      images: ["https://res.cloudinary.com/demo/image/upload/v1/sample.jpg"],
    },
    allProperties: [],
    isLoading: false,
  }),
}));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: { id: "user-1", email: "admin@example.com" },
    isAdmin: true,
    loading: false,
    signOut: vi.fn(),
    refreshRole: vi.fn(),
  }),
}));

vi.mock("@/hooks/useOfferSettings", async () => {
  const { DEFAULT_OFFER_SETTINGS } = await import("@/lib/offers");
  return {
    OFFER_SETTINGS_QUERY_KEY: ["offer_settings"],
    useOfferSettings: () => ({
      data: DEFAULT_OFFER_SETTINGS,
      isLoading: false,
    }),
  };
});

vi.mock("@/integrations/firebase/client", () => ({
  db: null,
  auth: null,
  getStorageInstance: () => null,
}));

function renderWithProviders(ui: React.ReactElement, initialRoute = "/") {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <TooltipProvider>
        <MemoryRouter initialEntries={[initialRoute]}>{ui}</MemoryRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

describe("Desktop page render smoke tests", () => {
  beforeEach(() => {
    Object.defineProperty(window, "innerWidth", { writable: true, configurable: true, value: 1280 });
    Object.defineProperty(window, "scrollTo", { writable: true, value: vi.fn() });
    globalThis.IntersectionObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as any;
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as any;
  });

  it("renders Index cleanly", () => {
    const { container } = renderWithProviders(<Index />);
    expect(container.firstChild).not.toBeNull();
  });

  it("renders Properties cleanly", () => {
    const { container } = renderWithProviders(<Properties />);
    expect(container.firstChild).not.toBeNull();
  });

  it("renders PropertyDetail cleanly", () => {
    const { container } = renderWithProviders(
      <Routes>
        <Route path="/property/:id" element={<PropertyDetail />} />
      </Routes>,
      "/property/prop-1"
    );
    expect(container.firstChild).not.toBeNull();
  });

  it("renders About cleanly", () => {
    const { container } = renderWithProviders(<About />);
    expect(container.firstChild).not.toBeNull();
  });

  it("renders LandingPage cleanly", () => {
    const { container } = renderWithProviders(
      <LandingPage slugOverride="rent-mavdi" />,
      "/rent-mavdi"
    );
    expect(container.firstChild).not.toBeNull();
  });

  it("renders BookSlot cleanly", () => {
    const { container } = renderWithProviders(<BookSlot />, "/book?propertyId=prop-1");
    expect(container.firstChild).not.toBeNull();
  });

  it("renders AddEditProperty cleanly", () => {
    const { container } = renderWithProviders(<AddEditProperty />, "/add-property");
    expect(container.firstChild).not.toBeNull();
  });

  it("renders Dashboard cleanly", () => {
    const { container } = renderWithProviders(<Dashboard />, "/dashboard");
    expect(container.firstChild).not.toBeNull();
  });
});
