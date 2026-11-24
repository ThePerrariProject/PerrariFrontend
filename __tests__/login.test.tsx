import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const push = vi.fn();

vi.mock("next/navigation", () => ({
    useRouter: () => ({ push }),
}));

vi.mock("../app/routes", () => ({
    login: vi.fn(),
    getSessionTokens: vi.fn((response) => ({
        accessToken: response.session?.accessToken ?? response.accessToken,
        refreshToken: response.session?.refreshToken ?? response.refreshToken,
    })),
    getAuthError: vi.fn(() => "Credenciales incorrectas"),
}));

import Home from "../app/page";
import { login } from "../app/routes";

const mockedLogin = vi.mocked(login);

function renderLogin() {
    render(<Home />);

    const email = screen.getByPlaceholderText("Correo") as HTMLInputElement;
    const password = screen.getByPlaceholderText("Contraseña") as HTMLInputElement;

    fireEvent.change(email, { target: { value: "admin@perrari.com" } });
    fireEvent.change(password, { target: { value: "Secreto123!" } });

    return { email, password };
}

describe("Login", () => {
    afterEach(() => {
        cleanup();
    });

    beforeEach(() => {
        vi.clearAllMocks();
        localStorage.clear();
        sessionStorage.clear();
    });

    test("inicia sesión y guarda los tokens cuando no requiere 2FA", async () => {
        mockedLogin.mockResolvedValue({
            requiresTwoFactor: false,
            accessToken: "access-token",
            refreshToken: "refresh-token",
        });

        renderLogin();
        fireEvent.click(screen.getByRole("button", { name: "Ingresar" }));

        await waitFor(() => {
            expect(mockedLogin).toHaveBeenCalledWith("admin@perrari.com", "Secreto123!");
        });

        expect(localStorage.getItem("accessToken")).toBe("access-token");
        expect(localStorage.getItem("refreshToken")).toBe("refresh-token");
        expect(push).toHaveBeenCalledWith("/perfil/seguridad/2fa");
    });

    test("guarda el token temporal y redirige a 2FA", async () => {
        mockedLogin.mockResolvedValue({
            requiresTwoFactor: true,
            twoFactorToken: "two-factor-token",
        });

        renderLogin();
        fireEvent.click(screen.getByRole("button", { name: "Ingresar" }));

        await waitFor(() => {
            expect(push).toHaveBeenCalledWith("/login/2fa");
        });

        expect(sessionStorage.getItem("twoFactorToken")).toBe("two-factor-token");
    });

    test("muestra el error de autenticación", async () => {
        mockedLogin.mockRejectedValue(new Error("Unauthorized"));

        renderLogin();
        fireEvent.click(screen.getByRole("button", { name: "Ingresar" }));

        expect(await screen.findByText("Credenciales incorrectas")).toBeDefined();
        expect(push).not.toHaveBeenCalled();
    });
});
