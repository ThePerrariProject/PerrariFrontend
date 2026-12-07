import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import QuoteForm from "../../app/ventas/_components/QuoteForm";
import { formatMoney } from "../../app/ventas/_lib/format";
import { ROUTES } from "../../app/ventas/_lib/routes";
import { errorTitle } from "../../app/ventas/_lib/types";

const mocks = vi.hoisted(() => ({
  clientes: vi.fn(),
  vehiculos: vi.fn(),
  simular: vi.fn(),
  crear: vi.fn(),
  can: vi.fn(),
  push: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, replace: vi.fn(), back: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/ventas/cotizaciones/nueva",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("../../app/ventas/_lib/ventas-service", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  buscarClientes: mocks.clientes,
  buscarVehiculosDisponibles: mocks.vehiculos,
  simularCotizacion: mocks.simular,
  crearCotizacion: mocks.crear,
}));

vi.mock("../../app/ventas/_lib/session", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useSalesPermissions: () => ({ can: mocks.can }),
}));

const base = { brand: "Marca Prueba", year: 2025 };
const vehiculos = [
  { ...base, id: "v1", model: "Uno", vin: "VINFICTICIO000001", salePrice: 100000 },
  { ...base, id: "v2", model: "Dos", vin: "VINFICTICIO000002", salePrice: 220000 },
];

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-03-10T18:00:00Z"));
  vi.resetAllMocks();
  mocks.can.mockReturnValue(true);
  mocks.clientes.mockResolvedValue([]);
  mocks.vehiculos.mockResolvedValue(vehiculos);
  // La simulación del servidor queda pendiente: se ve el cálculo local
  mocks.simular.mockReturnValue(new Promise(() => {}));
});

afterEach(() => {
  vi.useRealTimers();
});

async function elegirVehiculo(id: string) {
  const user = userEvent.setup();
  render(<QuoteForm />);
  await screen.findByRole("option", { name: /VINFICTICIO000001/ });
  await user.selectOptions(screen.getByLabelText("Vehículo disponible"), id);
  return user;
}

const resumen = (etiqueta: string | RegExp) =>
  screen.getByText(etiqueta, { selector: "p" }).nextElementSibling?.textContent;

describe("Simulador de cotización", () => {
  it("de contado iguala el enganche al total y lo bloquea", async () => {
    await elegirVehiculo("v1");
    expect(screen.getByLabelText("Enganche")).toBeDisabled();
    expect(screen.getByLabelText("Enganche")).toHaveValue(100000);
    expect(resumen("Monto a financiar")).toBe(formatMoney(0));
  });

  it.each([
    ["v1", "12", 8884.88],
    ["v2", "24", 10356.16],
  ])("calcula la mensualidad de %s a %s meses", async (id, plazo, mensualidad) => {
    const user = await elegirVehiculo(id);
    await user.selectOptions(screen.getByLabelText("Plazo"), plazo);
    expect(screen.getByLabelText("Enganche")).toBeEnabled();
    expect(resumen(/^Mensualidad/)).toBe(formatMoney(mensualidad));
  });

  it("resta el enganche del monto a financiar", async () => {
    const user = await elegirVehiculo("v1");
    await user.selectOptions(screen.getByLabelText("Plazo"), "12");
    await user.type(screen.getByLabelText("Enganche"), "20000");
    expect(resumen("Monto a financiar")).toBe(formatMoney(80000));
  });

  it("guarda la cotización y abre su detalle", async () => {
    mocks.crear.mockResolvedValue({ id: "c1" });
    const user = await elegirVehiculo("v1");
    await user.click(screen.getByRole("button", { name: "Guardar cotización" }));
    expect(mocks.crear).toHaveBeenCalledWith({
      clientId: "",
      vehicleId: "v1",
      downPayment: undefined,
      termMonths: 0,
      validUntil: "2026-03-25",
    });
    expect(mocks.push).toHaveBeenCalledWith(`${ROUTES.quote("c1")}?created=1`);
  });

  it("muestra el error si no se puede guardar", async () => {
    const error = new Error("fallo simulado");
    mocks.crear.mockRejectedValue(error);
    const user = await elegirVehiculo("v1");
    await user.click(screen.getByRole("button", { name: "Guardar cotización" }));
    expect(await screen.findByText(errorTitle(error))).toBeInTheDocument();
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("sin permiso de crear no muestra el formulario", () => {
    mocks.can.mockImplementation((p: string) => p === "SALES:READ");
    render(<QuoteForm />);
    expect(screen.queryByRole("button", { name: "Guardar cotización" })).not.toBeInTheDocument();
  });
});
