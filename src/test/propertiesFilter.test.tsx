import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Properties from "@/pages/Properties";

vi.mock("@/hooks/useProperties", () => ({
  useProperties: () => ({
    data: [
      {
        id: "prop-1",
        title: "2 BHK Flat in Mavdi",
        type: "Flat",
        status: "For Rent",
        price: 14000,
        location: "Mavdi",
      },
      {
        id: "prop-2",
        title: "3 BHK Flat in Kalawad Road",
        type: "Flat",
        status: "For Rent",
        price: 22000,
        location: "Kalawad Road",
      },
    ],
    isLoading: false,
  }),
}));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: null,
    isAdmin: false,
    loading: false,
    signOut: vi.fn(),
  }),
}));

describe("Properties mobile filter sheet", () => {
  it("opens the mobile filter sheet and shows all locations in the area picker", async () => {
    render(
      <MemoryRouter>
        <Properties />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole("button", { name: /filters/i }));
    expect(await screen.findByText("Filter Properties")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /choose zone or area/i }));
    expect(await screen.findByText("Select Zone / Area (2)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Kalawad Road" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mavdi" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Mavdi" }));
    expect(await screen.findByRole("button", { name: /show \(1\) units/i })).toBeInTheDocument();
  });
});
