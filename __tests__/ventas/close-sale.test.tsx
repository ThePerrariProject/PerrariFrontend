import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CloseSale from "../../app/ventas/_components/CloseSale";
import { formatMoney } from "../../app/ventas/_lib/format";

const mocks = vi.hoisted(() => ({
  clientes: vi.fn(),
  vehiculos: vi.fn(),
  bloquear: vi.fn(),
  cerrar: vi.fn(),
  liberar: vi.fn(),
  can: vi.fn(),
}));

vi.mock("next/navigation", () => {
  const params = new URLSearchParams("cliente=c1&vehiculo=v1");
  const router = { push: vi.fn(), replace: vi.fn(), back: vi.fn(), refresh: vi.fn() };
  return {
    useSearchParams: () => params,
    useRouter: () => router,
    usePathname: () => "/ventas/nueva",
  };
});

vi.mock("../../app/ventas/_lib/ventas-service", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  buscarClientes: mocks.clientes,
  buscarVehiculosDisponibles: mocks.vehiculos,
  bloquearVehiculoParaVenta: mocks.bloquear,
  cerrarVenta: mocks.cerrar,
  liberarVehiculoDeVenta: mocks.liberar,
}));

vi.mock("../../app/ventas/_lib/session", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useSalesPermissions: () => ({ can: mocks.can }),
}));

vi.mock("../../app/components/ui/ConfirmDialog", () => ({
  ConfirmDialog: (p: { open: boolean; title: string; confirmLabel: string; onConfirm: () => void; children: ReactNode }) =>
    p.open ? (
      <div role="dialog" aria-label={p.title}>
        {p.children}
        <button type="button" onClick={p.onConfirm}>{p.confirmLabel}</button>
      </div>
    ) : null,
}));

const apartado = (expiresAt: string) => ({
  lock: { userId: "u1", userName: "Asesor Prueba", expiresAt },
});

beforeEach(() => {
  vi.resetAllMocks();
  mocks.can.mockReturnValue(true);
  mocks.clientes.mockResolvedValue([{ id: "c1", name: "Cliente Prueba", rfc: "XAXX010101000" }]);
  mocks.vehiculos.mockResolvedValue([
    { id: "v1", brand: "Marca Prueba", model: "Uno", year: 2025, vin: "VINFICTICIO000001", salePrice: 100000 },
  ]);
  mocks.bloquear.mockResolvedValue(apartado("2099-01-01T00:00:00Z"));
  mocks.liberar.mockResolvedValue(undefined);
});

async function abrir() {
  const user = userEvent.setup();
  render(<CloseSale />);
  await screen.findByLabelText("Método de pago");
  return user;
}

const resumen = (etiqueta: string) =>
  screen.getByText(etiqueta, { selector: "p" }).nextElementSibling?.textContent;

describe("Cierre de venta", () => {
  it.each(["CASH", "TRANSFER", "CARD"])("con %s el enganche es el total", async (metodo) => {
    const user = await abrir();
    await user.selectOptions(screen.getByLabelText("Método de pago"), metodo);
    expect(screen.getByLabelText("Enganche")).toBeDisabled();
    expect(screen.getByLabelText("Enganche")).toHaveValue(100000);
    expect(resumen("Saldo pendiente")).toBe(formatMoney(0));
  });

  it("en financiamiento pide enganche y calcula el saldo", async () => {
    const user = await abrir();
    await user.selectOptions(screen.getByLabelText("Método de pago"), "FINANCING");
    expect(screen.getByLabelText("Enganche")).toBeEnabled();
    await user.type(screen.getByLabelText("Enganche"), "20000");
    expect(resumen("Saldo pendiente")).toBe(formatMoney(80000));
  });

  it("en financiamiento rechaza un enganche igual al total", async () => {
    const user = await abrir();
    await user.selectOptions(screen.getByLabelText("Método de pago"), "FINANCING");
    await user.type(screen.getByLabelText("Enganche"), "100000");
    expect(screen.getByText("En financiamiento el enganche debe ser menor al total.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirmar cierre" })).toBeDisabled();
  });

  it("si el apartado venció no deja confirmar", async () => {
    mocks.bloquear.mockResolvedValue(apartado("2000-01-01T00:00:00Z"));
    await abrir();
    expect(await screen.findByText(/El apartado venció/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Volver a apartar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirmar cierre" })).toBeDisabled();
  });

  it("cierra la venta y muestra el folio", async () => {
    mocks.cerrar.mockResolvedValue({ id: "s1", folio: "F-PRUEBA-1", total: 100000, financedAmount: 0, status: "COMPLETED" });
    const user = await abrir();
    const confirmar = screen.getByRole("button", { name: "Confirmar cierre" });
    await waitFor(() => expect(confirmar).toBeEnabled());
    await user.click(confirmar);
    await user.click(screen.getByRole("button", { name: "Cerrar venta" }));
    expect(await screen.findByText("F-PRUEBA-1")).toBeInTheDocument();
    expect(mocks.cerrar).toHaveBeenCalledWith(
      expect.objectContaining({ clientId: "c1", vehicleId: "v1", paymentMethod: "CASH" }),
    );
    // Deuda técnica: hoy también intenta liberar el vehículo ya vendido
    expect(mocks.liberar).toHaveBeenCalledWith("v1");
  });

  it("sin permiso de crear no aparta ningún vehículo", () => {
    mocks.can.mockImplementation((p: string) => p === "SALES:READ");
    render(<CloseSale />);
    expect(screen.queryByRole("button", { name: "Confirmar cierre" })).not.toBeInTheDocument();
    expect(mocks.bloquear).not.toHaveBeenCalled();
  });
});
