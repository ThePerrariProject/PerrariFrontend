// app/clientes/_services/clientesService.js

// ============================================================================
// 1. SIMULACIÓN DE PERMISOS DE SESIÓN
// [BACKEND] Cuando exista autenticación real, reemplaza este arreglo y las
// funciones auxiliares por los permisos del usuario en su sesión/JWT/contexto.
// ============================================================================
let permisosActivos = [
  "CLIENTS:READ",
  "CLIENTS:CREATE",
  "CLIENTS:UPDATE",
  "CLIENTS:DELETE",
];

// [BACKEND] Consultar permisos desde la sesión activa del usuario.
export function tienePermiso(permiso) {
  return permisosActivos.includes(permiso);
}

// [BACKEND] Obtener el arreglo de permisos del usuario autenticado.
export function obtenerPermisosActuales() {
  return [...permisosActivos];
}

// [BACKEND] Eliminar este simulador en producción; los permisos vendrán del backend.
export function alternarPermisoSimulado(permiso) {
  if (permisosActivos.includes(permiso)) {
    permisosActivos = permisosActivos.filter((p) => p !== permiso);
  } else {
    permisosActivos = [...permisosActivos, permiso];
  }
  return [...permisosActivos];
}

// ============================================================================
// 2. DATOS SIMULADOS (26 CLIENTES FICTICIOS VEROSÍMILES)
// [BACKEND] Borrar CLIENTES_DB cuando se conecten los endpoints reales.
// ============================================================================
let CLIENTES_DB = [
  {
    id: "CLI-1001",
    nombre: "Grupo Industrial del Norte S.A. de C.V.",
    rfc: "GIN980415K82",
    telefono: "8717129900",
    correo: "compras@ginorte.mx",
    fechaAlta: "2026-01-12",
    compras: [
      { id: "VTA-501", vehiculo: "Ferrari Roma 2024", fechaCompra: "2026-02-10", monto: 5450000 },
      { id: "VTA-518", vehiculo: "Ferrari Portofino M 2023", fechaCompra: "2026-06-18", monto: 4890000 },
    ],
  },
  {
    id: "CLI-1002",
    nombre: "Alejandro Villarreal Garza",
    rfc: "VIGA840519HT3",
    telefono: "8712345678",
    correo: "avillarreal@lagunacorp.com",
    fechaAlta: "2026-01-18",
    compras: [
      { id: "VTA-504", vehiculo: "Ferrari 296 GTB 2025", fechaCompra: "2026-03-02", monto: 6950000 },
    ],
  },
  {
    id: "CLI-1003",
    nombre: "Fernanda Elizondo Montemayor",
    rfc: "EIMF901103M21",
    telefono: "8183451122",
    correo: "fer.elizondo@gmail.com",
    fechaAlta: "2026-02-04",
    compras: [],
  },
  {
    id: "CLI-1004",
    nombre: "Logística y Transportes Coahuila S.A.",
    rfc: "LTC0508229A1",
    telefono: "8717408811",
    correo: "direccion@ltcoahuila.mx",
    fechaAlta: "2026-02-15",
    compras: [
      { id: "VTA-510", vehiculo: "Ferrari Purosangue 2025", fechaCompra: "2026-04-12", monto: 9200000 },
    ],
  },
  {
    id: "CLI-1005",
    nombre: "Carlos Eduardo Mendoza Ríos",
    rfc: "MERC790228PL9",
    telefono: "5543219876",
    correo: "cmendoza.rios@outlook.com",
    fechaAlta: "2026-02-22",
    compras: [],
  },
  {
    id: "CLI-1006",
    nombre: "Inmobiliaria Torreón Centro S. de R.L.",
    rfc: "ITC120910QW4",
    telefono: "8717164500",
    correo: "contacto@itcentro.mx",
    fechaAlta: "2026-03-01",
    compras: [
      { id: "VTA-512", vehiculo: "Ferrari F8 Tributo 2022", fechaCompra: "2026-05-05", monto: 6100000 },
    ],
  },
  {
    id: "CLI-1007",
    nombre: "Valeria Sofía Treviño Cantú",
    rfc: "TECV930714DF8",
    telefono: "8119876543",
    correo: "valeria.trevino@estudioarch.mx",
    fechaAlta: "2026-03-09",
    compras: [],
  },
  {
    id: "CLI-1008",
    nombre: "Roberto Carlos Saldívar Ochoa",
    rfc: "SAOR751201B76",
    telefono: "8711122334",
    correo: "rsaldivar@medicaespecial.com",
    fechaAlta: "2026-03-19",
    compras: [
      { id: "VTA-515", vehiculo: "Ferrari 488 Pista 2020", fechaCompra: "2026-05-28", monto: 7300000 },
    ],
  },
  {
    id: "CLI-1009",
    nombre: "Constructora del Nazas S.A. de C.V.",
    rfc: "CNA140325J19",
    telefono: "8717501920",
    correo: "administracion@nazasconstrucciones.mx",
    fechaAlta: "2026-04-02",
    compras: [],
  },
  {
    id: "CLI-1010",
    nombre: "Mariana del Bosque Aguirre",
    rfc: "BOAM880912V54",
    telefono: "3336789012",
    correo: "mariana.bosque@yahoo.com.mx",
    fechaAlta: "2026-04-11",
    compras: [
      { id: "VTA-521", vehiculo: "Ferrari California T 2018", fechaCompra: "2026-07-09", monto: 3450000 },
    ],
  },
  {
    id: "CLI-1011",
    nombre: "Héctor Manuel Zambrano Lozano",
    rfc: "ZALH810630N88",
    telefono: "8182340987",
    correo: "hzambrano@inversionesregio.com",
    fechaAlta: "2026-04-20",
    compras: [
      { id: "VTA-525", vehiculo: "Ferrari SF90 Stradale 2024", fechaCompra: "2026-08-14", monto: 11200000 },
      { id: "VTA-530", vehiculo: "Ferrari Roma Spider 2025", fechaCompra: "2026-09-22", monto: 5980000 },
    ],
  },
  {
    id: "CLI-1012",
    nombre: "Agroindustrias de La Laguna S.P.R.",
    rfc: "ALA081117TR2",
    telefono: "8717223344",
    correo: "finanzas@agrolaguna.com.mx",
    fechaAlta: "2026-05-03",
    compras: [],
  },
  {
    id: "CLI-1013",
    nombre: "Patricia Eugenia Fuentes Navarro",
    rfc: "FUNP860408C32",
    telefono: "8713456789",
    correo: "paty.fuentes@hotmail.com",
    fechaAlta: "2026-05-14",
    compras: [],
  },
  {
    id: "CLI-1014",
    nombre: "Jorge Luis Domínguez Pereyra",
    rfc: "DOPJ721024E91",
    telefono: "6144123456",
    correo: "jdominguez@minerianorte.mx",
    fechaAlta: "2026-05-26",
    compras: [
      { id: "VTA-528", vehiculo: "Ferrari 812 Superfast 2021", fechaCompra: "2026-08-30", monto: 7850000 },
    ],
  },
  {
    id: "CLI-1015",
    nombre: "Despacho Jurídico Corporativo S.C.",
    rfc: "DJC170130L65",
    telefono: "5552901144",
    correo: "socios@djclegal.mx",
    fechaAlta: "2026-06-05",
    compras: [],
  },
  {
    id: "CLI-1016",
    nombre: "Sofía Carolina Herrera Bustamante",
    rfc: "HEBS950819R10",
    telefono: "8718901234",
    correo: "sofia.herrera@disenomx.com",
    fechaAlta: "2026-06-17",
    compras: [],
  },
  {
    id: "CLI-1017",
    nombre: "Eduardo Antonio Madero Quiroga",
    rfc: "MAQE770311U47",
    telefono: "8444156677",
    correo: "emadero@vinoscoahuila.com",
    fechaAlta: "2026-07-01",
    compras: [
      { id: "VTA-533", vehiculo: "Ferrari GTC4Lusso 2019", fechaCompra: "2026-10-03", monto: 4650000 },
    ],
  },
  {
    id: "CLI-1018",
    nombre: "Tecnología y Automatización Industrial S.A.",
    rfc: "TAI190612P73",
    telefono: "8717904455",
    correo: "compras@tai-mexico.com",
    fechaAlta: "2026-07-14",
    compras: [],
  },
  {
    id: "CLI-1019",
    nombre: "Gabriela Beatriz Ortiz Valdés",
    rfc: "OIVG911225A89",
    telefono: "8715678901",
    correo: "gaby.ortiz@clinicadental.mx",
    fechaAlta: "2026-07-28",
    compras: [],
  },
  {
    id: "CLI-1020",
    nombre: "Ricardo Arturo Cepeda González",
    rfc: "CEGR830905M14",
    telefono: "8114567890",
    correo: "rcepeda@acerosdelnorte.mx",
    fechaAlta: "2026-08-08",
    compras: [
      { id: "VTA-536", vehiculo: "Ferrari 296 GTS 2025", fechaCompra: "2026-10-19", monto: 7490000 },
    ],
  },
  {
    id: "CLI-1021",
    nombre: "Comercializadora Automotriz Gómez Palacio S.A.",
    rfc: "CAG110418H20",
    telefono: "8717142288",
    correo: "contacto@cagp.com.mx",
    fechaAlta: "2026-08-21",
    compras: [],
  },
  {
    id: "CLI-1022",
    nombre: "Daniela Alejandra Morales Siller",
    rfc: "MOSD940214K51",
    telefono: "8716781234",
    correo: "daniela.morales@gmail.com",
    fechaAlta: "2026-09-04",
    compras: [],
  },
  {
    id: "CLI-1023",
    nombre: "Fernando José Ibarra Castañeda",
    rfc: "IACF760709G38",
    telefono: "6622109988",
    correo: "fibarra@sonoraexport.com",
    fechaAlta: "2026-09-18",
    compras: [
      { id: "VTA-539", vehiculo: "Ferrari F12berlinetta 2017", fechaCompra: "2026-11-02", monto: 4950000 },
    ],
  },
  {
    id: "CLI-1024",
    nombre: "Energía Solar del Desierto S.A. de C.V.",
    rfc: "ESD200503X96",
    telefono: "8717803311",
    correo: "proyectos@solardesierto.mx",
    fechaAlta: "2026-10-01",
    compras: [],
  },
  {
    id: "CLI-1025",
    nombre: "Mauricio Esteban Rentería Padilla",
    rfc: "REPM891130T42",
    telefono: "8719012345",
    correo: "mrenteria@consultoriafinanciera.mx",
    fechaAlta: "2026-10-15",
    compras: [],
  },
  {
    id: "CLI-1026",
    nombre: "Claudia Lorena Ávila Domínguez",
    rfc: "AIDC870618S15",
    telefono: "5539871122",
    correo: "claudia.avila@grupomoda.mx",
    fechaAlta: "2026-11-05",
    compras: [
      { id: "VTA-542", vehiculo: "Ferrari Portofino 2020", fechaCompra: "2026-11-18", monto: 4200000 },
    ],
  },
];

// ============================================================================
// 3. UTILIDADES Y VALIDACIONES DE NEGOCIO
// [BACKEND] Eliminar `esperar` cuando haya latencia real de red/API.
// ============================================================================
const esperar = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms));

export function validarDatosCliente({ nombre, rfc, telefono, correo }) {
  const errores = {};

  if (!nombre || !nombre.trim()) {
    errores.nombre = "El nombre o razón social es obligatorio.";
  } else if (nombre.trim().length < 3) {
    errores.nombre = "Debe contener al menos 3 caracteres.";
  }

  const rfcLimpio = (rfc || "").trim().toUpperCase();
  const regexRFC = /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/;
  if (!rfcLimpio) {
    errores.rfc = "El RFC es obligatorio.";
  } else if (rfcLimpio.length !== 12 && rfcLimpio.length !== 13) {
    errores.rfc = "El RFC debe tener 12 caracteres (persona moral) o 13 (persona física).";
  } else if (!regexRFC.test(rfcLimpio)) {
    errores.rfc = "Formato de RFC inválido. Usa solo letras mayúsculas y números (ej. VIGA840519HT3).";
  }

  const telLimpio = (telefono || "").trim();
  if (!telLimpio) {
    errores.telefono = "El teléfono es obligatorio.";
  } else if (!/^\d{10}$/.test(telLimpio)) {
    errores.telefono = "El teléfono debe tener exactamente 10 dígitos numéricos.";
  }

  const correoLimpio = (correo || "").trim();
  const regexCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!correoLimpio) {
    errores.correo = "El correo electrónico es obligatorio.";
  } else if (!regexCorreo.test(correoLimpio)) {
    errores.correo = "Ingresa un correo electrónico válido (ej. usuario@dominio.com).";
  }

  return errores;
}

// ============================================================================
// 4. FUNCIONES DE SERVICIO (DEVUELVEN PROMESAS)
// ============================================================================

/**
 * [BACKEND] Reemplazar por GET /api/clientes?busqueda=...&pagina=...&porPagina=...
 * Debe devolver { items, total, pagina, totalPaginas } y lanzar Error si !res.ok.
 */
export async function listarClientes({
  busqueda = "",
  pagina = 1,
  porPagina = 8,
  simularError = false, // [BACKEND] Quitar este parámetro de prueba al conectar la API
} = {}) {
  await esperar(400);

  if (simularError) {
    throw new Error("No se pudo conectar con el servidor de clientes. Intenta nuevamente.");
  }

  const termino = busqueda.trim().toLowerCase();
  const filtrados = termino
    ? CLIENTES_DB.filter(
        (c) =>
          c.nombre.toLowerCase().includes(termino) ||
          c.rfc.toLowerCase().includes(termino)
      )
    : [...CLIENTES_DB];

  const total = filtrados.length;
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
  const paginaSegura = Math.min(Math.max(1, pagina), totalPaginas);
  const inicio = (paginaSegura - 1) * porPagina;
  const items = filtrados.slice(inicio, inicio + porPagina);

  return {
    items,
    total,
    pagina: paginaSegura,
    totalPaginas,
  };
}

/**
 * [BACKEND] Reemplazar por GET /api/clientes/:id
 * Debe devolver el expediente del cliente (incluyendo su historial de compras) o null si es 404.
 */
export async function obtenerCliente(id) {
  await esperar(350);
  const cliente = CLIENTES_DB.find((c) => c.id === id);
  if (!cliente) {
    return null;
  }
  return { ...cliente, compras: [...(cliente.compras || [])] };
}

/**
 * [BACKEND] Reemplazar por POST /api/clientes con body JSON { nombre, rfc, telefono, correo }.
 * Si el backend responde 409/400 por RFC duplicado u otra regla, lanzar Error con su mensaje.
 */
export async function crearCliente(datos) {
  await esperar(500);

  const rfcNormalizado = datos.rfc.trim().toUpperCase();
  const duplicado = CLIENTES_DB.some((c) => c.rfc === rfcNormalizado);
  if (duplicado) {
    throw new Error(`Ya existe un cliente registrado con el RFC ${rfcNormalizado}.`);
  }

  const nuevoNumero = 1001 + CLIENTES_DB.length;
  const hoy = new Date().toISOString().split("T")[0];

  const nuevoCliente = {
    id: `CLI-${nuevoNumero}`,
    nombre: datos.nombre.trim(),
    rfc: rfcNormalizado,
    telefono: datos.telefono.trim(),
    correo: datos.correo.trim().toLowerCase(),
    fechaAlta: hoy,
    compras: [],
  };

  CLIENTES_DB = [nuevoCliente, ...CLIENTES_DB];
  return { ...nuevoCliente };
}

/**
 * [BACKEND] Reemplazar por PUT o PATCH /api/clientes/:id con body JSON { nombre, rfc, telefono, correo }.
 * Si el backend responde 404 o 409 (RFC duplicado), lanzar Error con su mensaje.
 */
export async function actualizarCliente(id, datos) {
  await esperar(500);

  const indice = CLIENTES_DB.findIndex((c) => c.id === id);
  if (indice === -1) {
    throw new Error("El cliente que intentas actualizar no existe.");
  }

  const rfcNormalizado = datos.rfc.trim().toUpperCase();
  const duplicado = CLIENTES_DB.some(
    (c) => c.rfc === rfcNormalizado && c.id !== id
  );
  if (duplicado) {
    throw new Error(`Otro cliente ya tiene registrado el RFC ${rfcNormalizado}.`);
  }

  const actualizado = {
    ...CLIENTES_DB[indice],
    nombre: datos.nombre.trim(),
    rfc: rfcNormalizado,
    telefono: datos.telefono.trim(),
    correo: datos.correo.trim().toLowerCase(),
  };

  CLIENTES_DB[indice] = actualizado;
  return { ...actualizado };
}