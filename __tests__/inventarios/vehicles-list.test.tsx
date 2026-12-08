import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import VehiclesList from "../../app/inventarios/_components/VehiclesList";

const mocks = vi.hoisted(() => ({
  listar: vi.fn(),
  opciones: vi.fn(),
  can: vi.fn(),
  profile: { id: "usuario-prueba" },
}));

vi.mock("next/navigation", () => {
  const params = new URLSearchParams();
  return {
    useSearchParams: () => params,
    usePathname: () => "/inventarios",
    useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), refresh: vi.fn() }),
  };
});

vi.mock("../../app/inventarios/_lib/inventory-service", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  listarVehiculos: mocks.listar,
  obtenerOpcionesFiltro: mocks.opciones,
}));

vi.mock("../../app/inventarios/_lib/permissions", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  usePermissions: () => ({ profile: mocks.profile, can: mocks.can }),
}));

const vehiculo = {
  id: "v1",
  vin: "VINFICTICIO000001",
  brand: "Marca Prueba",
  model: "Modelo Uno",
  year: 2025,
  color: "Rojo",
  price: 250000,
  branchId: "b1",
  branchName: "Sucursal Centro",
  status: "AVAILABLE",
  lock: null,
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.can.mockReturnValue(true);
  mocks.opciones.mockResolvedValue({ branches: [], years: [] });
  mocks.listar.mockResolvedValue({ items: [vehiculo], total: 1 });
});

describe("Lista de vehículos", () => {
  it("muestra el estado de carga", () => {
    mocks.listar.mockReturnValue(new Promise(() => {}));
    render(<VehiclesList />);
    expect(screen.getByText("Cargando vehículos…")).toBeInTheDocument();
  });

  it("muestra los vehículos recibidos", async () => {
    render(<VehiclesList />);
    const tabla = await screen.findByRole("table", { name: "Listado de vehículos" });
    expect(within(tabla).getByText("VINFICTICIO000001")).toBeInTheDocument();
    expect(screen.getByText(/de 1 vehículos/)).toBeInTheDocument();
  });

  it("muestra el estado vacío", async () => {
    mocks.listar.mockResolvedValue({ items: [], total: 0 });
    render(<VehiclesList />);
    expect(await screen.findByText(/No hay vehículos que coincidan/)).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("ante un error permite reintentar", async () => {
    mocks.listar.mockRejectedValueOnce(new Error("fallo simulado"));
    const user = userEvent.setup();
    render(<VehiclesList />);
    await user.click(await screen.findByRole("button", { name: "Reintentar" }));
    expect(await screen.findByRole("table")).toBeInTheDocument();
  });

  it("sin permiso de crear ni editar oculta esas opciones", async () => {
    mocks.can.mockImplementation((p: string) => p === "VEHICLES:READ");
    render(<VehiclesList />);
    await screen.findByRole("table");
    expect(screen.queryByRole("link", { name: /Registrar vehículo/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Editar/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Transferir/ })).not.toBeInTheDocument();
  });

  it("sin permiso de lectura no muestra el listado", () => {
    mocks.can.mockReturnValue(false);
    render(<VehiclesList />);
    expect(screen.queryByRole("search")).not.toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});
