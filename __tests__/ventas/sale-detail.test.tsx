import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SaleDetail from "../../app/ventas/_components/SaleDetail";
import { errorTitle } from "../../app/ventas/_lib/types";

const mocks = vi.hoisted(() => ({
  obtener: vi.fn(),
  cancelar: vi.fn(),
  can: vi.fn(),
  profile: { id: "p1", userId: "u1", isAdmin: false },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/ventas/s1",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("../../app/ventas/_lib/ventas-service", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  obtenerVenta: mocks.obtener,
  cancelarVenta: mocks.cancelar,
}));

vi.mock("../../app/ventas/_lib/session", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useSalesPermissions: () => ({ can: mocks.can, profile: mocks.profile }),
}));

vi.mock("../../app/ventas/_components/ProfileSwitcher", () => ({ default: () => null }));

vi.mock("../../app/components/ui/ConfirmDialog", () => ({
  ConfirmDialog: (p: { open: boolean; title: string; confirmLabel: string; confirmDisabled?: boolean; error?: string | null; onConfirm: () => void; children: ReactNode }) =>
    p.open ? (
      <div role="dialog" aria-label={p.title}>
        {p.children}
        {p.error && <p role="alert">{p.error}</p>}
        <button type="button" disabled={p.confirmDisabled} onClick={p.onConfirm}>{p.confirmLabel}</button>
      </div>
    ) : null,
}));

const venta = {
  id: "s1",
  folio: "F-PRUEBA-1",
  status: "COMPLETED",
  date: "2026-03-10T18:00:00Z",
  advisorId: "u1",
  advisorName: "Asesor Prueba",
  paymentMethod: "CASH",
  client: { name: "Cliente Prueba", rfc: "XAXX010101000", phone: "0000000000", email: "cliente@example.com" },
  vehicle: { brand: "Marca Prueba", model: "Uno", year: 2025, color: "Rojo", vin: "VINFICTICIO000001" },
  total: 100000,
  downPayment: 100000,
  financedAmount: 0,
  quotationNumber: null,
  reason: null,
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.can.mockReturnValue(true);
  mocks.profile.userId = "u1";
  mocks.profile.isAdmin = false;
  mocks.obtener.mockResolvedValue(venta);
});

async function abrirVenta() {
  render(<SaleDetail id="s1" />);
  await screen.findByText("Cliente Prueba");
}

async function abrirDialogo() {
  const user = userEvent.setup();
  await abrirVenta();
  await user.click(screen.getByRole("button", { name: "Cancelar venta" }));
  return { user, dialogo: screen.getByRole("dialog") };
}

const botonCancelar = () => screen.queryByRole("button", { name: "Cancelar venta" });

describe("Cancelar venta", () => {
  it("muestra la carga", () => {
    mocks.obtener.mockReturnValue(new Promise(() => {}));
    render(<SaleDetail id="s1" />);
    expect(screen.getByRole("status")).toHaveTextContent("Cargando venta…");
  });

  it("muestra el error de carga", async () => {
    const error = new Error("fallo simulado");
    mocks.obtener.mockRejectedValue(error);
    render(<SaleDetail id="s1" />);
    expect(await screen.findByText(errorTitle(error))).toBeInTheDocument();
  });

  it("la ve el asesor que la cerró", async () => {
    await abrirVenta();
    expect(botonCancelar()).toBeInTheDocument();
  });

  it("no la ve otro asesor", async () => {
    mocks.profile.userId = "u2";
    await abrirVenta();
    expect(botonCancelar()).not.toBeInTheDocument();
  });

  it("la ve un administrador", async () => {
    mocks.profile.userId = "u2";
    mocks.profile.isAdmin = true;
    await abrirVenta();
    expect(botonCancelar()).toBeInTheDocument();
  });

  it("no aparece sin permiso de eliminar", async () => {
    mocks.can.mockImplementation((p: string) => p === "SALES:READ");
    await abrirVenta();
    expect(botonCancelar()).not.toBeInTheDocument();
  });

  it("no aparece en una venta ya cancelada", async () => {
    mocks.obtener.mockResolvedValue({ ...venta, status: "CANCELLED", reason: "Motivo previo" });
    await abrirVenta();
    expect(screen.getByText(/Motivo previo/)).toBeInTheDocument();
    expect(botonCancelar()).not.toBeInTheDocument();
  });

  it("exige un motivo de hasta 500 caracteres", async () => {
    const { user, dialogo } = await abrirDialogo();
    const motivo = within(dialogo).getByRole("textbox", { name: /Motivo/ });
    const confirmar = within(dialogo).getByRole("button", { name: "Cancelar venta" });
    expect(motivo).toHaveAttribute("maxlength", "500");
    expect(confirmar).toBeDisabled();
    await user.type(motivo, "   ");
    expect(confirmar).toBeDisabled();
    await user.type(motivo, "Cambio de opinión");
    expect(confirmar).toBeEnabled();
  });

  it("cancela con el motivo y vuelve a consultar la venta", async () => {
    mocks.cancelar.mockResolvedValue(undefined);
    const { user, dialogo } = await abrirDialogo();
    await user.type(within(dialogo).getByRole("textbox", { name: /Motivo/ }), "Cambio de opinión");
    mocks.obtener.mockResolvedValue({ ...venta, status: "CANCELLED", reason: "Cambio de opinión" });
    await user.click(within(dialogo).getByRole("button", { name: "Cancelar venta" }));
    expect(mocks.cancelar).toHaveBeenCalledWith("s1", { reason: "Cambio de opinión" });
    expect(await screen.findByText(/Motivo de cancelación/)).toBeInTheDocument();
  });

  it("si falla muestra el error y deja abierta la ventana", async () => {
    const error = new Error("fallo simulado");
    mocks.cancelar.mockRejectedValue(error);
    const { user, dialogo } = await abrirDialogo();
    await user.type(within(dialogo).getByRole("textbox", { name: /Motivo/ }), "Cambio de opinión");
    await user.click(within(dialogo).getByRole("button", { name: "Cancelar venta" }));
    expect(await within(dialogo).findByRole("alert")).toHaveTextContent(errorTitle(error));
  });
});
