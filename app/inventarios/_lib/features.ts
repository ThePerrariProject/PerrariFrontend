// Funciones del módulo que dependen de decisiones o cambios pendientes del backend.
// Mientras estén en false, la interfaz las oculta; al resolverlas se cambia el valor y se conecta.
// Cada una está documentada en LEEME-INTEGRACION.txt.
export const FEATURES = {
  /** El backend no tiene un endpoint de existencias (resumen por sucursal y estatus). */
  stockSummary: false,
  /** El listado de la API solo filtra por texto, sucursal y estatus (no por año ni por rango de precio). */
  yearFilter: false,
  priceFilter: false,
  /** La API solo dice si una unidad está bloqueada (isLocked); no hay filtro "Bloqueada". */
  blockedFilter: false,
  /** La API no guarda el motivo de un traslado ni de un cambio de precio. */
  transferReason: false,
  priceReason: false,
  /** La sucursal en la API no tiene ciudad ni activar/desactivar. */
  branchCity: false,
  branchDeactivation: false,
} as const;
