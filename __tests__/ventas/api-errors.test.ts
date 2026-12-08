import { describe, it, expect } from "vitest";
import { toServiceError } from "../../app/ventas/_lib/api-errors";
import { ServiceError, GENERIC_ERROR, errorTitle } from "../../app/ventas/_lib/types";

const GENERICO = "No fue posible completar la operación. Inténtelo más tarde.";

// Simula la respuesta de error de axios con datos ficticios.
const httpError = (status: number, data?: unknown) => ({
  isAxiosError: true,
  response: { status, data },
});

describe("toServiceError: errores que no vienen de la API", () => {
  it("devuelve el mismo ServiceError si ya lo era", () => {
    const original = new ServiceError("conflict", "Ya existe.");
    expect(toServiceError(original)).toBe(original);
  });

  it("convierte un error cualquiera en un mensaje genérico", () => {
    const resultado = toServiceError(new Error("detalle interno"));
    expect(resultado.kind).toBe("server");
    expect(resultado.title).toBe(GENERICO);
    expect(resultado.title).not.toContain("detalle interno");
  });

  it("maneja valores vacíos sin fallar", () => {
    expect(toServiceError(null).title).toBe(GENERICO);
    expect(toServiceError(undefined).title).toBe(GENERICO);
  });

  it("avisa cuando no hay conexión con el servidor", () => {
    const resultado = toServiceError({ isAxiosError: true });
    expect(resultado.kind).toBe("server");
    expect(resultado.title).toBe("No fue posible conectar con el servidor.");
  });
});

describe("toServiceError: 400", () => {
  it("toma el primer mensaje de cada campo", () => {
    const resultado = toServiceError(
      httpError(400, {
        title: "Datos inválidos",
        errors: { ClientId: ["Cliente requerido.", "Otro mensaje"], DownPayment: "Enganche inválido." },
      }),
    );
    expect(resultado.kind).toBe("validation");
    expect(resultado.title).toBe("Datos inválidos");
    expect(resultado.fieldErrors).toEqual({
      clientId: "Cliente requerido.",
      downPayment: "Enganche inválido.",
    });
  });

  it("traduce los campos de la API a los del formulario", () => {
    const resultado = toServiceError(
      httpError(400, { title: "Datos inválidos", errors: { TermMonths: ["Plazo inválido."] } }),
      { termMonths: "plazo" },
    );
    expect(resultado.fieldErrors).toEqual({ plazo: "Plazo inválido." });
  });

  it("ignora campos sin mensaje", () => {
    const resultado = toServiceError(
      httpError(400, { title: "Datos inválidos", errors: { ClientId: [], DownPayment: "" } }),
    );
    expect(resultado.fieldErrors).toBeUndefined();
  });

  it("cambia el título en inglés por uno en español", () => {
    const resultado = toServiceError(
      httpError(400, { title: "One or more validation errors occurred.", errors: { ClientId: ["Mal."] } }),
    );
    expect(resultado.title).toBe("Revise los datos ingresados.");
  });

  it("usa el mensaje en español si no viene título", () => {
    const resultado = toServiceError(httpError(400, {}));
    expect(resultado.kind).toBe("validation");
    expect(resultado.title).toBe("Revise los datos ingresados.");
    expect(resultado.fieldErrors).toBeUndefined();
  });

  it("usa el detalle de la API cuando no hay título", () => {
    const resultado = toServiceError(httpError(400, { detail: "El enganche es demasiado alto." }));
    expect(resultado.title).toBe("El enganche es demasiado alto.");
  });
});

describe("toServiceError: otros códigos", () => {
  it("401 pide ingresar de nuevo", () => {
    const resultado = toServiceError(httpError(401));
    expect(resultado.kind).toBe("forbidden");
    expect(resultado.title).toBe("Su sesión ha expirado. Ingrese nuevamente.");
  });

  it("403 muestra el título de la API si viene", () => {
    const resultado = toServiceError(httpError(403, { title: "Solo el asesor que cerró la venta puede cancelarla." }));
    expect(resultado.kind).toBe("forbidden");
    expect(resultado.title).toBe("Solo el asesor que cerró la venta puede cancelarla.");
  });

  it("403 sin título avisa que no hay permiso", () => {
    const resultado = toServiceError(httpError(403));
    expect(resultado.kind).toBe("forbidden");
    expect(resultado.title).toBe("No tiene permiso para realizar esta acción.");
  });

  it("404 usa el título de la API o un mensaje por defecto", () => {
    expect(toServiceError(httpError(404, { title: "Venta no encontrada." })).title).toBe("Venta no encontrada.");
    const sinTitulo = toServiceError(httpError(404, {}));
    expect(sinTitulo.kind).toBe("not_found");
    expect(sinTitulo.title).toBe("No se encontró el recurso solicitado.");
  });

  it("404 usa el detalle cuando no hay título", () => {
    expect(toServiceError(httpError(404, { detail: "No existe la cotización." })).title).toBe(
      "No existe la cotización.",
    );
  });

  it.each([409, 422, 423])("%i es un conflicto y muestra el título de la API", (codigo) => {
    const resultado = toServiceError(httpError(codigo, { title: "La unidad ya está vendida." }));
    expect(resultado.kind).toBe("conflict");
    expect(resultado.title).toBe("La unidad ya está vendida.");
  });

  it("un conflicto sin título ni detalle muestra el mensaje genérico", () => {
    const resultado = toServiceError(httpError(409, {}));
    expect(resultado.kind).toBe("conflict");
    expect(resultado.title).toBe(GENERICO);
  });

  it("ignora un título vacío o con solo espacios", () => {
    expect(toServiceError(httpError(404, { title: "   " })).title).toBe("No se encontró el recurso solicitado.");
  });

  it("un 500 muestra el mensaje genérico sin detalles internos", () => {
    const resultado = toServiceError(httpError(500, { title: "NullReferenceException en línea 42" }));
    expect(resultado.kind).toBe("server");
    expect(resultado.title).toBe(GENERICO);
  });

  it("tolera una respuesta que no es un objeto", () => {
    const resultado = toServiceError(httpError(404, "<html>error</html>"));
    expect(resultado.title).toBe("No se encontró el recurso solicitado.");
  });
});

describe("errorTitle", () => {
  it("muestra el título de un ServiceError", () => {
    expect(errorTitle(new ServiceError("conflict", "Ya existe."))).toBe("Ya existe.");
  });

  it("muestra un mensaje general para cualquier otro error", () => {
    expect(errorTitle(new Error("interno"))).toBe(GENERIC_ERROR);
    expect(errorTitle(undefined)).toBe(GENERIC_ERROR);
  });
});
