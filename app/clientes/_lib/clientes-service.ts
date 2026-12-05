import {
  createClient as apiCreateClient,
  deactivateClient as apiDeactivateClient,
  getClient as apiGetClient,
  getClientSales as apiGetClientSales,
  listClients as apiListClients,
  updateClient as apiUpdateClient,
  updateClientCreditStatus as apiUpdateClientCreditStatus,
  type ClientApiRecord,
  type ClientTypeApi,
  type CreditStatusApi,
} from "../../routes";
import { buildClientFullName, normalizeRfc } from "./dictionaries";
import {
  ServiceError,
  type Cliente,
  type ClienteOption,
  type ClienteSalesHistory,
  type CreateClienteInput,
  type ListClientesParams,
  type PagedClientes,
  type UpdateClienteInput,
} from "./types";

export { ServiceError } from "./types";

type ClientePayloadInput = CreateClienteInput | UpdateClienteInput;

function buildClienteWritePayload(input: ClientePayloadInput) {
  const clientType: ClientTypeApi = input.clientType;
  const firstName = input.firstName.trim();
  const lastName =
    clientType === "CORPORATE" ? null : (input.lastName ?? "").trim() || null;
  const name = buildClientFullName({
    clientType,
    firstName,
    lastName: lastName ?? "",
  });

  return {
    name,
    rfc: normalizeRfc(input.rfc),
    firstName,
    lastName,
    email: input.email.trim(),
    phone: input.phone.trim(),
    clientType,
    creditStatus: input.creditStatus ?? "ACTIVE",
    address: (input.address ?? "").trim() || null,
  };
}

function toCamelCaseKey(key: string): string {
  const cleaned = key.includes(".") ? key.split(".").pop() ?? key : key;
  return cleaned.charAt(0).toLowerCase() + cleaned.slice(1);
}

function toServiceError(error: unknown): ServiceError {
  if (error instanceof ServiceError) {
    return error;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "isAxiosError" in error &&
    Boolean((error as { isAxiosError?: boolean }).isAxiosError)
  ) {
    const axiosErr = error as {
      response?: {
        status?: number;
        data?: {
          title?: string;
          message?: string;
          detail?: string;
          errors?: Record<string, string[]>;
        };
      };
    };

    const status = axiosErr.response?.status ?? 500;
    const data = axiosErr.response?.data;

    const fieldErrors = data?.errors
      ? Object.fromEntries(
          Object.entries(data.errors)
            .filter(([, messages]) => Array.isArray(messages) && messages.length > 0)
            .map(([field, messages]) => [toCamelCaseKey(field), messages[0]]),
        )
      : undefined;

    const message =
      data?.title ??
      data?.message ??
      data?.detail ??
      "No fue posible completar la operación.";

    return new ServiceError(status, message, fieldErrors);
  }

  if (typeof error === "object" && error !== null && "status" in error) {
    const httpErr = error as { status?: number; message?: string };
    return new ServiceError(
      Number(httpErr.status) || 500,
      httpErr.message || "No fue posible completar la operación.",
    );
  }

  return new ServiceError(500, "No fue posible conectar con el servidor.");
}

async function wrap<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    throw toServiceError(error);
  }
}

function toCliente(record: ClientApiRecord): Cliente {
  const clientType: ClientTypeApi =
    record.clientType ?? record.client_type ?? "INDIVIDUAL";
  const creditStatus: CreditStatusApi =
    record.creditStatus ?? record.credit_status ?? "ACTIVE";
  const firstName = (record.firstName ?? record.first_name ?? "").trim();
  const lastName =
    clientType === "CORPORATE"
      ? ""
      : (record.lastName ?? record.last_name ?? "").trim();

  return {
    id: record.id,
    rfc: normalizeRfc(record.rfc ?? ""),
    firstName,
    lastName,
    fullName: buildClientFullName({ clientType, firstName, lastName }),
    email: (record.email ?? "").trim(),
    phone: (record.phone ?? "").trim(),
    clientType,
    creditStatus,
    address: (record.address ?? "").trim(),
    isActive: record.isActive ?? record.is_active ?? creditStatus !== "SUSPENDED",
    createdAt: record.createdAt ?? record.created_at ?? "",
    updatedAt: record.updatedAt ?? record.updated_at ?? "",
  };
}

export async function listarClientes(
  params: ListClientesParams = {},
): Promise<PagedClientes> {
  return wrap(async () => {
    const paged = await apiListClients({
      search: params.search?.trim() || undefined,
      clientType:
        params.clientType && params.clientType !== "ALL"
          ? params.clientType
          : undefined,
      creditStatus:
        params.creditStatus && params.creditStatus !== "ALL"
          ? params.creditStatus
          : undefined,
      isActive: params.isActive,
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 10,
    });

    const items = (paged.items ?? []).map(toCliente);

    return {
      items,
      total: paged.totalCount ?? items.length,
      totalCount: paged.totalCount ?? items.length,
      page: paged.page ?? params.page ?? 1,
      pageSize: paged.pageSize ?? params.pageSize ?? 10,
      totalPages: paged.totalPages ?? 1,
    };
  });
}

export async function obtenerCliente(id: string): Promise<Cliente> {
  return wrap(async () => toCliente(await apiGetClient(id)));
}

export async function crearCliente(input: CreateClienteInput): Promise<Cliente> {
  return wrap(async () => {
    const payload = buildClienteWritePayload(input);
    const created = await apiCreateClient(payload);
    return toCliente(created);
  });
}

export async function actualizarCliente(
  id: string,
  input: UpdateClienteInput,
): Promise<Cliente> {
  return wrap(async () => {
    const payload = buildClienteWritePayload(input);
    const updated = await apiUpdateClient(id, payload);
    return toCliente(updated);
  });
}

export async function cambiarEstatusCredito(
  id: string,
  creditStatus: CreditStatusApi,
): Promise<Cliente> {
  return wrap(async () => toCliente(await apiUpdateClientCreditStatus(id, creditStatus)));
}

export const actualizarEstatusCredito = cambiarEstatusCredito;

export async function darDeBajaCliente(id: string): Promise<void> {
  return wrap(() => apiDeactivateClient(id));
}

export async function obtenerComprasDelCliente(
  clientId: string,
): Promise<ClienteSalesHistory> {
  try {
    const response = await apiGetClientSales(clientId);
    const rawItems = Array.isArray(response) ? response : (response.items ?? []);

    return {
      available: true,
      items: rawItems.map((sale) => {
        const rawSale = sale as Record<string, unknown>;
        return {
          id: String(rawSale.id ?? ""),
          folio: String(rawSale.folio ?? rawSale.code ?? rawSale.id ?? ""),
          total: Number(rawSale.total ?? rawSale.amount ?? 0) || 0,
          status: String(rawSale.status ?? "COMPLETADA"),
          createdAt: String(rawSale.createdAt ?? rawSale.created_at ?? ""),
        };
      }),
    };
  } catch (error) {
    const mapped = toServiceError(error);
    if (mapped.status === 404 || mapped.status === 501) {
      return {
        available: false,
        message:
          "El historial de compras no está disponible hasta que el módulo de Ventas esté habilitado.",
        items: [],
      };
    }
    throw mapped;
  }
}

export async function buscarClientes(query: string): Promise<ClienteOption[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const result = await listarClientes({
    search: trimmed,
    page: 1,
    pageSize: 15,
  });

  return result.items.map((client) => ({
    id: client.id,
    rfc: client.rfc,
    fullName: client.fullName,
    email: client.email,
    creditStatus: client.creditStatus,
    clientType: client.clientType,
  }));
}