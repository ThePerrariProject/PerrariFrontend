import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import TopBar from "../../app/components/layout/TopBar";

const mocks = vi.hoisted(() => ({
  can: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
  avisarVentas: vi.fn(),
  avisarInventarios: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: mocks.replace, back: vi.fn(), refresh: mocks.refresh, prefetch: vi.fn() }),
}));

vi.mock("../../app/ventas/_lib/session", () => ({
  useSalesPermissions: () => ({ can: mocks.can }),
  notifySalesSessionChanged: mocks.avisarVentas,
}));

vi.mock("../../app/inventarios/_lib/session", () => ({
  notifySessionChanged: mocks.avisarInventarios,
}));

beforeEach(() => {
  vi.resetAllMocks();
  mocks.can.mockReturnValue(true);
  localStorage.clear();
  sessionStorage.clear();
});

describe("Barra superior", () => {
  it("al cerrar sesión borra los datos y manda al inicio de sesión", async () => {
    localStorage.setItem("accessToken", "token-ficticio");
    sessionStorage.setItem("twoFactorToken", "token-ficticio");
    const user = userEvent.setup();
    render(<TopBar />);
    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));
    expect(localStorage.getItem("accessToken")).toBeNull();
    expect(sessionStorage.getItem("twoFactorToken")).toBeNull();
    expect(mocks.avisarVentas).toHaveBeenCalled();
    expect(mocks.avisarInventarios).toHaveBeenCalled();
    expect(mocks.replace).toHaveBeenCalledWith("/");
  });

  it("muestra Ventas y Cotizaciones con permiso", () => {
    render(<TopBar />);
    const menu = screen.getByRole("navigation", { name: "Principal" });
    expect(within(menu).getByRole("link", { name: "Ventas" })).toHaveAttribute("href", "/ventas");
    expect(within(menu).getByRole("link", { name: "Cotizaciones" })).toBeInTheDocument();
  });

  it("las oculta sin permiso, también en el menú móvil", async () => {
    mocks.can.mockReturnValue(false);
    const user = userEvent.setup();
    render(<TopBar />);
    await user.click(screen.getByRole("button", { name: "Abrir menú" }));
    expect(screen.getByRole("navigation", { name: "Navegación móvil" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Ventas" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Cotizaciones" })).not.toBeInTheDocument();
  });
});
