type QueryParams = Record<string, string | number | boolean | undefined | null>;

type ApiConfig = {
  headers?: Record<string, string>;
  body?: unknown;
  params?: QueryParams;
};

type ApiResponse<T> = {
  data: T;
  status: number;
};

type ApiError = {
  isAxiosError: true;
  response?: {
    status?: number;
    data?: {
      title?: string;
      message?: string;
      error?: string;
      detail?: string;
      errors?: Record<string, string[]>;
    };
  };
};

class ApiClient {
  private readonly baseURL =
    process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:5009";
  private readonly timeout = 30000;
  private readonly defaultHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    "Cache-Control": "no-cache",
  };
  private readonly requestInterceptors: Array<(config: ApiConfig) => ApiConfig> = [];
  private readonly responseInterceptors: Array<(status: number, url: string) => void> = [];

  interceptors = {
    request: {
      use: (interceptor: (config: ApiConfig) => ApiConfig) => {
        this.requestInterceptors.push(interceptor);
      },
    },
    response: {
      use: (interceptor: (status: number, url: string) => void) => {
        this.responseInterceptors.push(interceptor);
      },
    },
  };

  private buildUrl(url: string, params?: QueryParams): string {
    if (!params) {
      return `${this.baseURL}${url}`;
    }

    const searchParams = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== "") {
        searchParams.append(key, String(value));
      }
    }

    const queryString = searchParams.toString();
    return queryString ? `${this.baseURL}${url}?${queryString}` : `${this.baseURL}${url}`;
  }

  private async request<T>(
    method: string,
    url: string,
    data?: unknown,
    options?: { params?: QueryParams },
  ): Promise<ApiResponse<T>> {
    let config: ApiConfig = {
      headers: { ...this.defaultHeaders },
      body: data,
      params: options?.params,
    };

    for (const interceptor of this.requestInterceptors) {
      config = interceptor(config);
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(this.buildUrl(url, config.params), {
        method,
        credentials: "include",
        headers: config.headers,
        body: data === undefined ? undefined : JSON.stringify(data),
        signal: controller.signal,
      });

      for (const interceptor of this.responseInterceptors) {
        interceptor(response.status, url);
      }

      const text = await response.text();
      let responseData: T;

      try {
        responseData = text ? (JSON.parse(text) as T) : ({} as T);
      } catch {
        responseData = text as T;
      }

      if (!response.ok) {
        const error: ApiError = {
          isAxiosError: true,
          response: {
            status: response.status,
            data: responseData as ApiError["response"] extends { data?: infer D } ? D : never,
          },
        };
        throw error;
      }

      return { data: responseData, status: response.status };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  get<T>(url: string, options?: { params?: QueryParams }) {
    return this.request<T>("GET", url, undefined, options);
  }

  post<T>(url: string, data?: unknown, options?: { params?: QueryParams }) {
    return this.request<T>("POST", url, data, options);
  }

  put<T>(url: string, data?: unknown, options?: { params?: QueryParams }) {
    return this.request<T>("PUT", url, data, options);
  }

  patch<T>(url: string, data?: unknown, options?: { params?: QueryParams }) {
    return this.request<T>("PATCH", url, data, options);
  }

  delete<T>(url: string, options?: { params?: QueryParams }) {
    return this.request<T>("DELETE", url, undefined, options);
  }
}

const api = new ApiClient();

const axios = {
  isAxiosError<T = unknown>(error: unknown): error is ApiError & { response?: { data?: T } } {
    return Boolean(
      typeof error === "object" &&
      error !== null &&
      "isAxiosError" in error &&
      (error as { isAxiosError?: boolean }).isAxiosError,
    );
  },
};

function accessTokenExpired(token: string): boolean {
  try {
    const payloadPart = token.split(".")[1];
    if (!payloadPart) return true;

    const base64 = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const payload = JSON.parse(atob(padded)) as { exp?: number };

    if (typeof payload.exp !== "number") return false;
    return payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

function expireSession() {
  if (typeof window === "undefined") return;

  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  sessionStorage.removeItem("twoFactorToken");
  sessionStorage.removeItem("recoveryCodes");

  if (window.location.pathname !== "/") {
    window.location.replace("/");
  }
}

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const accessToken = localStorage.getItem("accessToken");

    if (accessToken) {
      if (accessTokenExpired(accessToken)) {
        expireSession();
      } else {
        config.headers = {
          ...config.headers,
          Authorization: `Bearer ${accessToken}`,
        };
      }
    }
  }

  return config;
});

api.interceptors.response.use((status, url) => {
  const isAuthAttempt =
    url.includes("/api/auth/login") ||
    url.includes("/api/auth/2fa/verify") ||
    url.includes("/api/auth/recovery") ||
    url.includes("/api/auth/forgot-password") ||
    url.includes("/api/auth/reset-password");

  // 403 significa que la identidad es válida pero el permiso no lo es.
  // Nunca debe terminar la sesión ni redirigir al login.
  if (status === 403) return;

  if (status === 401 && !isAuthAttempt) {
    if (typeof window === "undefined") return;

    const accessToken = localStorage.getItem("accessToken");

    if (!accessToken || accessTokenExpired(accessToken)) {
      expireSession();
      return;
    }

    // Algunos endpoints pueden clasificar la falta de permiso como 401.
    // Confirmar identidad con /api/auth/me antes de cerrar la sesión.
    const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:5009";

    void fetch(`${baseUrl}/api/auth/me`, {
      method: "GET",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
    }).then((response) => {
      if (!response.ok) expireSession();
    }).catch(() => {
      // Fallas de red no deben cerrar una sesión todavía válida.
    });
  }
});

export type AuthSession = {
  accessToken?: string;
  refreshToken?: string;
  user?: {
    twoFactorEnabled?: boolean;
  };
};

export type AuthResponse = {
  message?: string;
  error?: string;
  title?: string;
  detail?: string;
  requiresTwoFactor?: boolean;
  twoFactorToken?: string | null;
  session?: AuthSession;
  accessToken?: string;
  refreshToken?: string;
};

export type AuthUser = {
  id: string;
  username: string;
  email: string;
  roles: string[];
  twoFactorEnabled: boolean;
};

export type TwoFactorSetupResponse = {
  qrCodeBase64?: string;
  qrCode?: string;
  qrCodeDataUrl?: string;
  otpAuthUri?: string;
  secret?: string;
  manualKey?: string;
};

export type TwoFactorEnableResponse = {
  recoveryCodes?: string[];
  codes?: string[];
};

export type PagedResult<T> = {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
};

export type RoleSummary = { id: string; name: string };
export type UserListItem = {
  id: string;
  username: string;
  email: string;
  isActive: boolean;
  isLocked: boolean;
  twoFactorEnabled: boolean;
  roles: string[];
  createdAt: string;
};
export type UserDetail = {
  id: string;
  username: string;
  email: string;
  isActive: boolean;
  isLocked: boolean;
  lockedUntil: string | null;
  failedLoginCount: number;
  twoFactorEnabled: boolean;
  roles: RoleSummary[];
  createdAt: string;
  updatedAt: string;
};
export type RoleDetail = {
  id: string;
  name: string;
  description: string | null;
  permissions: PermissionDetail[];
};
export type PermissionDetail = {
  id: string;
  module: string;
  action: string;
  code: string;
  description: string | null;
};

export type ClientTypeApi = "INDIVIDUAL" | "CORPORATE";
export type CreditStatusApi = "ACTIVE" | "SUSPENDED" | "DELINQUENT";

export type ClientApiRecord = {
  id: string;
  rfc?: string;
  firstName?: string;
  first_name?: string;
  lastName?: string | null;
  last_name?: string | null;
  email?: string;
  phone?: string;
  clientType?: ClientTypeApi;
  client_type?: ClientTypeApi;
  creditStatus?: CreditStatusApi;
  credit_status?: CreditStatusApi;
  address?: string | null;
  isActive?: boolean;
  is_active?: boolean;
  createdAt?: string;
  created_at?: string;
  updatedAt?: string;
  updated_at?: string;
};

export type ListClientsApiParams = {
  search?: string;
  clientType?: ClientTypeApi;
  creditStatus?: CreditStatusApi;
  isActive?: boolean;
  page?: number;
  pageSize?: number;
};

export type CreateClientApiInput = {
  rfc: string;
  firstName: string;
  lastName?: string | null;
  email: string;
  phone: string;
  clientType: ClientTypeApi;
  creditStatus?: CreditStatusApi;
  address?: string | null;
};

export type UpdateClientApiInput = {
  rfc: string;
  firstName: string;
  lastName?: string | null;
  email: string;
  phone: string;
  clientType: ClientTypeApi;
  creditStatus?: CreditStatusApi;
  address?: string | null;
};

export type ClientSaleItem = {
  id: string;
  folio?: string;
  total?: number;
  status?: string;
  createdAt?: string;
};

export async function login(email: string, password: string) {
  const response = await api.post<AuthResponse>("/api/auth/login", {
    email,
    password,
  });
  return response.data;
}

export type PasswordResetResponse = {
  message?: string;
};

export async function forgotPassword(email: string) {
  const response = await api.post<PasswordResetResponse>("/api/auth/forgot-password", { email });
  return response.data;
}

export async function validatePasswordResetToken(token: string) {
  await api.get<unknown>("/api/auth/reset-password/validate", { params: { token } });
}

export async function resetPassword(token: string, newPassword: string) {
  await api.post<unknown>("/api/auth/reset-password", { token, newPassword });
}

export async function getMe() {
  const response = await api.get<AuthUser>("/api/auth/me");
  return response.data;
}

export async function verifyTwoFactor(code: string, twoFactorToken: string) {
  const response = await api.post<AuthResponse>("/api/auth/2fa/verify", {
    code,
    twoFactorToken,
  });
  return response.data;
}

export async function enableTwoFactor(code: string) {
  const response = await api.post<TwoFactorEnableResponse>("/api/auth/2fa/enable", { code });
  return response.data;
}

export function getRecoveryCodes(response: TwoFactorEnableResponse) {
  return response.recoveryCodes ?? response.codes ?? [];
}

export async function setupTwoFactor() {
  const response = await api.post<TwoFactorSetupResponse>(
    "/api/auth/2fa/setup",
  );
  return response.data;
}

export function getQrImageSource(response: TwoFactorSetupResponse) {
  const qrCode =
    response.qrCodeDataUrl ?? response.qrCodeBase64 ?? response.qrCode;

  if (!qrCode) {
    return null;
  }

  return qrCode.startsWith("data:image")
    ? qrCode
    : `data:image/png;base64,${qrCode}`;
}

export async function listUsers(params: { search?: string; roleId?: string; isActive?: boolean; page?: number; pageSize?: number }) {
  const response = await api.get<PagedResult<UserListItem>>("/api/users", { params });
  return response.data;
}
export async function getUser(id: string) {
  const response = await api.get<UserDetail>(`/api/users/${id}`);
  return response.data;
}
export async function createUser(input: { username: string; email: string; password: string; roleIds: string[] }) {
  const response = await api.post<UserDetail>("/api/users", input);
  return response.data;
}
export async function updateUser(id: string, input: { username: string; email: string }) {
  const response = await api.put<UserDetail>(`/api/users/${id}`, input);
  return response.data;
}
export async function setUserRoles(id: string, roleIds: string[]) {
  const response = await api.put<UserDetail>(`/api/users/${id}/roles`, { roleIds });
  return response.data;
}
export async function deactivateUser(id: string) {
  await api.post(`/api/users/${id}/deactivate`);
}
export async function reactivateUser(id: string) {
  await api.post(`/api/users/${id}/reactivate`);
}
export async function unlockUser(id: string) {
  await api.post(`/api/users/${id}/unlock`);
}
export async function resetUserTwoFactor(id: string) {
  await api.post(`/api/users/${id}/2fa/reset`);
}
export async function listRoles() {
  const response = await api.get<RoleDetail[]>("/api/roles");
  return response.data;
}
export async function getRole(id: string) {
  const response = await api.get<RoleDetail>(`/api/roles/${id}`);
  return response.data;
}
export async function listPermissions() {
  const response = await api.get<PermissionDetail[]>("/api/permissions");
  return response.data;
}
export async function setRolePermissions(id: string, permissionIds: string[]) {
  const response = await api.put<RoleDetail>(`/api/roles/${id}/permissions`, { permissionIds });
  return response.data;
}
export async function changePassword(currentPassword: string, newPassword: string) {
  await api.post("/api/auth/change-password", { currentPassword, newPassword });
}

export async function listClients(params: ListClientsApiParams = {}) {
  const response = await api.get<PagedResult<ClientApiRecord>>("/api/clients", {
    params: {
      search: params.search,
      clientType: params.clientType,
      creditStatus: params.creditStatus,
      isActive: params.isActive,
      page: params.page,
      pageSize: params.pageSize,
    },
  });
  return response.data;
}

export async function getClient(id: string) {
  const response = await api.get<ClientApiRecord>(`/api/clients/${id}`);
  return response.data;
}

export async function createClient(input: CreateClientApiInput) {
  const response = await api.post<ClientApiRecord>("/api/clients", input);
  return response.data;
}

export async function updateClient(id: string, input: UpdateClientApiInput) {
  const response = await api.put<ClientApiRecord>(`/api/clients/${id}`, input);
  return response.data;
}

export async function updateClientCreditStatus(id: string, creditStatus: CreditStatusApi) {
  const response = await api.patch<ClientApiRecord>(`/api/clients/${id}/credit-status`, {
    creditStatus,
  });
  return response.data;
}

export async function deactivateClient(id: string) {
  await api.delete(`/api/clients/${id}`);
}

export async function getClientSales(id: string) {
  const response = await api.get<ClientSaleItem[] | PagedResult<ClientSaleItem>>(
    `/api/clients/${id}/sales`,
  );
  return response.data;
}

export function getAuthStatus(error: unknown) {
  if (axios.isAxiosError(error)) {
    return error.response?.status;
  }
  return undefined;
}

export function getAuthError(error: unknown) {
  if (axios.isAxiosError<AuthResponse>(error)) {
    return (
      error.response?.data?.title ??
      error.response?.data?.message ??
      error.response?.data?.detail ??
      error.response?.data?.error ??
      "No se pudo completar la solicitud."
    );
  }

  return "No se pudo conectar con el servidor.";
}

export function getAuthFieldErrors(error: unknown): Record<string, string> {
  if (!axios.isAxiosError(error)) return {};

  const data = error.response?.data;
  const fields = data?.errors;
  if (!fields) return {};

  return Object.fromEntries(
    Object.entries(fields)
      .filter(([, messages]) => Array.isArray(messages) && messages.length > 0)
      .map(([field, messages]) => [field, messages[0]]),
  );
}

export function getSessionTokens(response: AuthResponse) {
  return {
    accessToken: response.session?.accessToken ?? response.accessToken,
    refreshToken: response.session?.refreshToken ?? response.refreshToken,
  };
}

export default api;