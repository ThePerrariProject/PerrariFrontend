// Rutas del módulo en un solo lugar. Ajusta las marcadas con TODO a las rutas reales del proyecto.
export const ROUTES = {
  home: "/",
  modules: "/", // TODO: ruta real de "Elección de módulo"
  personal: "/personal",
  newUser: "/personal/nuevo",
  user: (id: string) => `/personal/${id}`,
  editUser: (id: string) => `/personal/${id}/editar`,
  roles: "/personal/roles",
  myPassword: "/mi-cuenta/contrasena",
} as const;
