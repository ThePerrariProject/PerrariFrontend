// Rutas del módulo en un solo lugar. Ajusta las marcadas con TODO a las rutas reales del proyecto.
export const ROUTES = {
  home: "/",
  modules: "/", // TODO: ruta real de "Elección de módulo"
  vehicles: "/inventarios",
  newVehicle: "/inventarios/nuevo",
  vehicle: (id: string) => `/inventarios/${id}`,
  editVehicle: (id: string) => `/inventarios/${id}/editar`,
  stock: "/inventarios/existencias",
  branches: "/inventarios/sucursales",
  newBranch: "/inventarios/sucursales/nueva",
  editBranch: (id: string) => `/inventarios/sucursales/${id}/editar`,
  /** Listado ya filtrado. Los valores salen de las cifras del resumen de existencias. */
  vehiclesFiltered: (filters: { status?: string; branch?: string }) => {
    const params = new URLSearchParams();
    if (filters.status) params.set("status", filters.status);
    if (filters.branch) params.set("branch", filters.branch);
    const qs = params.toString();
    return qs ? `/inventarios?${qs}` : "/inventarios";
  },
} as const;
