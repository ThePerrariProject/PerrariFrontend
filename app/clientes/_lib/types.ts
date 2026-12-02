export type ClientType = "INDIVIDUAL" | "CORPORATE";
export type CreditStatus = "ACTIVE" | "SUSPENDED" | "DELINQUENT";

export type ClientPermission =
  | "CLIENTS:READ"
  | "CLIENTS:CREATE"
  | "CLIENTS:UPDATE"
  | "CLIENTS:DELETE";

export type ServiceErrorKind =
  | "validation"
  | "unauthenticated"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "server";

export class ServiceError extends Error {
  readonly status: number;
  readonly kind: ServiceErrorKind;
  readonly fieldErrors?: Record<string, string>;

  constructor(
    status: number,
    message: string,
    fieldErrors?: Record<string, string>,
  ) {
    super(message);
    this.name = "ServiceError";
    this.status = status;
    this.fieldErrors = fieldErrors;

    if (status === 400) {
      this.kind = "validation";
    } else if (status === 401) {
      this.kind = "unauthenticated";
    } else if (status === 403) {
      this.kind = "forbidden";
    } else if (status === 404) {
      this.kind = "not_found";
    } else if (status === 409) {
      this.kind = "conflict";
    } else {
      this.kind = "server";
    }
  }
}

export type Cliente = {
  id: string;
  rfc: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  clientType: ClientType;
  creditStatus: CreditStatus;
  address: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ClienteOption = {
  id: string;
  rfc: string;
  fullName: string;
  email: string;
  creditStatus: CreditStatus;
  clientType: ClientType;
};

export type ListClientesParams = {
  search?: string;
  clientType?: ClientType | "ALL";
  creditStatus?: CreditStatus | "ALL";
  isActive?: boolean;
  page?: number;
  pageSize?: number;
};

export type PagedClientes = {
  items: Cliente[];
  total: number;
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type CreateClienteInput = {
  rfc: string;
  firstName: string;
  lastName?: string;
  email: string;
  phone: string;
  clientType: ClientType;
  creditStatus?: CreditStatus;
  address?: string;
};

export type UpdateClienteInput = {
  rfc: string;
  firstName: string;
  lastName?: string;
  email: string;
  phone: string;
  clientType: ClientType;
  creditStatus?: CreditStatus;
  address?: string;
};

export type ClienteSale = {
  id: string;
  folio: string;
  total: number;
  status: string;
  createdAt: string;
};

export type ClienteSalesHistory = {
  available: boolean;
  message?: string;
  items: ClienteSale[];
};