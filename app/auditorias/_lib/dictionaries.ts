const SENSITIVE_FIELD_PATTERNS = [
  "password",
  "password_hash",
  "passwordhash",
  "secret",
  "two_factor_secret",
  "twofactorsecret",
  "token",
  "refresh_token",
  "refreshtoken",
  "access_token",
  "accesstoken",
  "salt",
  "api_key",
  "apikey",
];

export const TABLE_LABELS: Record<string, string> = {
  USERS: "Usuarios",
  VEHICLES: "Vehículos",
  BRANCHES: "Sucursales",
  ROLES: "Roles",
  PERMISSIONS: "Permisos",
  EMPLOYEES: "Personal",
  INVENTORY: "Inventarios",
  INVENTORIES: "Inventarios",
  CUSTOMERS: "Clientes",
  CLIENTS: "Clientes",
  SALES: "Ventas",
  AUDIT_LOGS: "Bitácora de auditoría",
};

export const ACTION_LABELS: Record<string, string> = {
  INSERT: "Alta",
  UPDATE: "Edición",
  DELETE: "Baja",
};

export const FIELD_LABELS: Record<string, string> = {
  id: "ID",
  name: "Nombre",
  full_name: "Nombre completo",
  first_name: "Nombre",
  last_name: "Apellido",
  email: "Correo electrónico",
  username: "Usuario",
  phone: "Teléfono",
  address: "Dirección",
  rfc: "RFC",
  curp: "CURP",
  code: "Código",
  plate: "Placa",
  plates: "Placas",
  brand: "Marca",
  model: "Modelo",
  year: "Año",
  vin: "NIV / VIN",
  color: "Color",
  sale_price: "Precio de venta",
  purchase_price: "Precio de compra",
  price: "Precio",
  cost: "Costo",
  total: "Total",
  subtotal: "Subtotal",
  tax: "Impuesto",
  discount: "Descuento",
  stock: "Existencia",
  quantity: "Cantidad",
  min_stock: "Stock mínimo",
  max_stock: "Stock máximo",
  is_active: "Activo",
  active: "Activo",
  status: "Estatus",
  role_id: "Rol",
  branch_id: "Sucursal",
  user_id: "Usuario",
  notes: "Notas",
  observations: "Observaciones",
  description: "Descripción",
  created_at: "Fecha de creación",
  updated_at: "Fecha de actualización",
  deleted_at: "Fecha de baja",
};

export const MODULE_STATUS_LABELS: Record<string, Record<string, string>> = {
  USERS: {
    ACTIVE: "Activo",
    INACTIVE: "Inactivo",
    LOCKED: "Bloqueado",
    PENDING: "Pendiente",
  },
  VEHICLES: {
    AVAILABLE: "Disponible",
    ASSIGNED: "Asignado",
    MAINTENANCE: "En mantenimiento",
    INACTIVE: "Baja",
  },
  BRANCHES: {
    ACTIVE: "Activa",
    INACTIVE: "Inactiva",
  },
  SALES: {
    PENDING: "Pendiente",
    COMPLETED: "Completada",
    CANCELLED: "Cancelada",
  },
};

const CURRENCY_FIELDS = new Set([
  "sale_price",
  "purchase_price",
  "price",
  "cost",
  "total",
  "subtotal",
  "tax",
  "discount",
  "amount",
]);

const DATE_FIELDS = new Set([
  "created_at",
  "updated_at",
  "deleted_at",
  "last_login_at",
  "expires_at",
]);

export function isSensitiveField(columnName: string): boolean {
  const normalized = columnName.trim().toLowerCase();
  return SENSITIVE_FIELD_PATTERNS.some((pattern) =>
    normalized.includes(pattern)
  );
}

export function getTableLabel(tableName?: string | null): string {
  if (!tableName) return "Sin módulo";
  const upper = tableName.trim().toUpperCase();
  return TABLE_LABELS[upper] ?? formatSnakeOrUpperToReadable(tableName);
}

export function getActionLabel(action?: string | null): string {
  if (!action) return "Desconocida";
  const upper = action.trim().toUpperCase();
  return ACTION_LABELS[upper] ?? action;
}

export function getFieldLabel(columnName: string): string {
  const key = columnName.trim().toLowerCase();
  return FIELD_LABELS[key] ?? columnName;
}

export function formatFieldValue(
  columnName: string,
  value: unknown,
  tableName?: string
): string {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  if (isSensitiveField(columnName)) {
    return "[Oculto por seguridad]";
  }

  if (typeof value === "boolean") {
    return value ? "Sí" : "No";
  }

  const normalizedCol = columnName.trim().toLowerCase();

  if (normalizedCol === "status" && typeof value === "string") {
    const upperTable = (tableName ?? "").trim().toUpperCase();
    const upperStatus = value.trim().toUpperCase();
    return MODULE_STATUS_LABELS[upperTable]?.[upperStatus] ?? value;
  }

  if (CURRENCY_FIELDS.has(normalizedCol) && typeof value === "number") {
    return new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency: "MXN",
      minimumFractionDigits: 2,
    }).format(value);
  }

  if (DATE_FIELDS.has(normalizedCol) && typeof value === "string") {
    const parsedDate = new Date(value);
    if (!Number.isNaN(parsedDate.getTime())) {
      return parsedDate.toLocaleString("es-MX", {
        dateStyle: "medium",
        timeStyle: "short",
      });
    }
  }

  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }

  return String(value);
}

function formatSnakeOrUpperToReadable(raw: string): string {
  const cleaned = raw.replace(/_/g, " ").toLowerCase();
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}