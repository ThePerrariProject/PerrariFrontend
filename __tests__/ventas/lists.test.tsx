import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import QuotesList from "../../app/ventas/_components/QuotesList";
import SalesList from "../../app/ventas/_components/SalesList";
import { errorTitle } from "../../app/ventas/_lib/types";

const mocks = vi.hoisted(() => ({ ventas: vi.fn(), cotizaciones: vi.fn(), can: vi.fn() }));

vi.mock("../../app/ventas/_lib/ventas-service", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  listarVentas: mocks.ventas,
  listarCotizaciones: mocks.cotizaciones,
}));
vi.mock("../../app/ventas/_lib/session", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useSalesPermissions: () => ({ can: mocks.can }),
}));
vi.mock("../../app/ventas/_components/ProfileSwitcher", () => ({ default: () => null }));

const comun = {
  client: { name: "Cliente Prueba" },
  vehicle: { brand: "Marca Prueba", model: "Uno", vin: "VINFICTICIO000001" },
  total: 100000,
};
const venta = { ...comun, id: "s1", folio: "V-PRUEBA", date: "2026-03-10T18:00:00Z", advisorName: "Asesor Prueba", paymentMethod: "CASH", status: "COMPLETED" };
const cotizacion = { ...comun, id: "c1", folio: "C-PRUEBA", downPayment: 20000, termMonths: 12, validUntil: "2026-03-25T18:00:00Z", status: "ACTIVE" };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.can.mockReturnValue(true);
});

describe.each([
  { nombre: "ventas", Lista: SalesList, servicio: mocks.ventas, item: venta },
  { nombre: "cotizaciones", Lista: QuotesList, servicio: mocks.cotizaciones, item: cotizacion },
])("Listado de $nombre", ({ nombre, Lista, servicio, item }) => {
  it("muestra la carga", () => {
    servicio.mockReturnValue(new Promise(() => {}));
    render(<Lista />);
    expect(screen.getByRole("status")).toHaveTextContent(`Cargando ${nombre}…`);
  });

  it("muestra el estado vacío", async () => {
    servicio.mockResolvedValue({ items: [], total: 0 });
    render(<Lista />);
    expect(await screen.findByText(`No hay ${nombre} para mostrar.`)).toBeInTheDocument();
  });

  it("muestra el error", async () => {
    const error = new Error("fallo simulado");
    servicio.mockRejectedValue(error);
    render(<Lista />);
    expect(await screen.findByText(errorTitle(error))).toBeInTheDocument();
  });

  it("muestra los datos, pagina y busca", async () => {
    servicio.mockResolvedValue({ items: [item], total: 9 });
    const user = userEvent.setup();
    render(<Lista />);
    const tabla = await screen.findByRole("table");
    expect(within(tabla).getByRole("link", { name: item.folio })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(servicio).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }));
    await user.type(screen.getByLabelText("Buscar"), "a");
    expect(servicio).toHaveBeenLastCalledWith(expect.objectContaining({ search: "a", page: 1 }));
  });

  it("sin permiso no muestra los filtros", () => {
    mocks.can.mockReturnValue(false);
    servicio.mockResolvedValue({ items: [], total: 0 });
    render(<Lista />);
    expect(screen.queryByRole("search")).not.toBeInTheDocument();
  });
});
