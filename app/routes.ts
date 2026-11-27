import axios from "axios";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:5009",
  timeout: 30000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    "Cache-Control": "no-cache",
  },
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const accessToken = localStorage.getItem("accessToken");

    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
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
