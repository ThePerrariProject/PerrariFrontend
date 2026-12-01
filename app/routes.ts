type ApiConfig = {
  headers?: Record<string, string>;
  body?: unknown;
};

type ApiResponse<T> = {
  data: T;
  status: number;
};

type ApiError = {
  isAxiosError: true;
  response?: {
    data?: {
      message?: string;
      error?: string;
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

  interceptors = {
    request: {
      use: (interceptor: (config: ApiConfig) => ApiConfig) => {
        this.requestInterceptors.push(interceptor);
      },
    },
  };

  private async request<T>(method: string, url: string, data?: unknown): Promise<ApiResponse<T>> {
    let config: ApiConfig = {
      headers: { ...this.defaultHeaders },
      body: data,
    };

    for (const interceptor of this.requestInterceptors) {
      config = interceptor(config);
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(`${this.baseURL}${url}`, {
        method,
        credentials: "include",
        headers: config.headers,
        body: data === undefined ? undefined : JSON.stringify(data),
        signal: controller.signal,
      });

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
            data: responseData as {
              message?: string;
              error?: string;
            },
          },
        };
        throw error;
      }

      return { data: responseData, status: response.status };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  get<T>(url: string) {
    return this.request<T>("GET", url);
  }

  post<T>(url: string, data?: unknown) {
    return this.request<T>("POST", url, data);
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

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const accessToken = localStorage.getItem("accessToken");

    if (accessToken) {
      config.headers = {
        ...config.headers,
        Authorization: `Bearer ${accessToken}`,
      };
    }
  }

  return config;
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

export async function login(email: string, password: string) {
  const response = await api.post<AuthResponse>("/api/auth/login", {
    email,
    password,
  });
  return response.data;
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

export function getAuthError(error: unknown) {
  if (axios.isAxiosError<AuthResponse>(error)) {
    return (
      error.response?.data?.message ??
      error.response?.data?.error ??
      "No se pudo completar la solicitud."
    );
  }

  return "No se pudo conectar con el servidor.";
}

export function getSessionTokens(response: AuthResponse) {
  return {
    accessToken: response.session?.accessToken ?? response.accessToken,
    refreshToken: response.session?.refreshToken ?? response.refreshToken,
  };
}

export default api;