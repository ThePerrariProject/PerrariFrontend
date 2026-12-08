// Pruebas de los hooks compartidos: use-async-data (inventarios, personal, ventas),
// use-action (inventarios y ventas) y use-now (inventarios y ventas).
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";

import { useAsyncData as useAsyncDataInventarios } from "../../app/inventarios/_lib/use-async-data";
import { useAsyncData as useAsyncDataPersonal } from "../../app/personal/_lib/use-async-data";
import { useAsyncData as useAsyncDataVentas } from "../../app/ventas/_lib/use-async-data";
import { useAction as useActionInventarios } from "../../app/inventarios/_lib/use-action";
import { useAction as useActionVentas } from "../../app/ventas/_lib/use-action";
import { useNow as useNowInventarios } from "../../app/inventarios/_lib/use-now";
import { useNow as useNowVentas } from "../../app/ventas/_lib/use-now";
import { errorTitle, ServiceError } from "../../app/inventarios/_lib/types";

function diferido<T>() {
  let resolve!: (valor: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

afterEach(() => {
  vi.useRealTimers();
});

// ---------------- useAsyncData ----------------
type UseAsyncData = <T>(
  load: () => Promise<T>,
  key: string,
) => { data?: T; error?: unknown; loading: boolean; reload: () => void };

const versionesAsyncData: [string, UseAsyncData][] = [
  ["inventarios", useAsyncDataInventarios as UseAsyncData],
  ["personal", useAsyncDataPersonal as UseAsyncData],
  ["ventas", useAsyncDataVentas as UseAsyncData],
];

describe.each(versionesAsyncData)("useAsyncData (%s)", (_modulo, useAsyncData) => {
  it("empieza cargando y luego entrega los datos", async () => {
    const load = vi.fn(() => Promise.resolve(["auto 1", "auto 2"]));
    const { result } = renderHook(() => useAsyncData(load, "lista"));

    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBeUndefined();

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toEqual(["auto 1", "auto 2"]);
    expect(result.current.error).toBeUndefined();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("si la carga falla entrega el error y deja de cargar", async () => {
    const falla = new Error("Falla simulada");
    const { result } = renderHook(() => useAsyncData(() => Promise.reject(falla), "lista"));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe(falla);
    expect(result.current.data).toBeUndefined();
  });

  it("al cambiar la clave vuelve a cargar y conserva los datos anteriores mientras tanto", async () => {
    const segunda = diferido<string>();
    const { result, rerender } = renderHook(
      ({ clave, load }: { clave: string; load: () => Promise<string> }) => useAsyncData(load, clave),
      { initialProps: { clave: "pagina-1", load: () => Promise.resolve("datos 1") } },
    );
    await waitFor(() => expect(result.current.data).toBe("datos 1"));

    rerender({ clave: "pagina-2", load: () => segunda.promise });

    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBe("datos 1");

    await act(async () => segunda.resolve("datos 2"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toBe("datos 2");
  });

  it("ignora una respuesta vieja que llega después de cambiar la clave", async () => {
    const vieja = diferido<string>();
    const nueva = diferido<string>();
    const { result, rerender } = renderHook(
      ({ clave, load }: { clave: string; load: () => Promise<string> }) => useAsyncData(load, clave),
      { initialProps: { clave: "busqueda-a", load: () => vieja.promise } },
    );

    rerender({ clave: "busqueda-b", load: () => nueva.promise });

    await act(async () => nueva.resolve("resultado B"));
    await waitFor(() => expect(result.current.data).toBe("resultado B"));

    await act(async () => vieja.resolve("resultado A"));
    expect(result.current.data).toBe("resultado B");
    expect(result.current.loading).toBe(false);
  });

  it("reload vuelve a cargar con la misma clave", async () => {
    let contador = 0;
    const load = vi.fn(() => Promise.resolve(++contador));
    const { result } = renderHook(() => useAsyncData(load, "lista"));
    await waitFor(() => expect(result.current.data).toBe(1));

    act(() => result.current.reload());
    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBe(1);

    await waitFor(() => expect(result.current.data).toBe(2));
    expect(result.current.loading).toBe(false);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("un error anterior no se muestra mientras se recarga", async () => {
    let falla = true;
    const load = vi.fn(() => (falla ? Promise.reject(new Error("Falla simulada")) : Promise.resolve("ok")));
    const { result } = renderHook(() => useAsyncData(load, "lista"));
    await waitFor(() => expect(result.current.error).toBeInstanceOf(Error));

    falla = false;
    act(() => result.current.reload());
    expect(result.current.error).toBeUndefined();

    await waitFor(() => expect(result.current.data).toBe("ok"));
    expect(result.current.error).toBeUndefined();
  });
});

// ---------------- useAction (inventarios) ----------------
describe("useAction (inventarios)", () => {
  it("si la tarea sale bien regresa true y no deja errores", async () => {
    const { result } = renderHook(() => useActionInventarios());

    let ok = false;
    await act(async () => {
      ok = await result.current.run(async () => {});
    });

    expect(ok).toBe(true);
    expect(result.current.busy).toBe(false);
    expect(result.current.error).toBeNull();
    expect(result.current.fieldErrors).toEqual({});
  });

  it("marca busy mientras la tarea está en curso", async () => {
    const tarea = diferido<void>();
    const { result } = renderHook(() => useActionInventarios());

    let promesa!: Promise<boolean>;
    act(() => {
      promesa = result.current.run(() => tarea.promise);
    });
    expect(result.current.busy).toBe(true);

    await act(async () => {
      tarea.resolve();
      await promesa;
    });
    expect(result.current.busy).toBe(false);
  });

  it("un error de validación se muestra en los campos, no como aviso general", async () => {
    const onConflict = vi.fn();
    const { result } = renderHook(() => useActionInventarios());
    const error = new ServiceError("validation", "Revise los datos ingresados.", { precio: "Debe ser mayor a 0." });

    let ok = true;
    await act(async () => {
      ok = await result.current.run(() => Promise.reject(error), { onConflict });
    });

    expect(ok).toBe(false);
    expect(result.current.error).toBeNull();
    expect(result.current.fieldErrors).toEqual({ precio: "Debe ser mayor a 0." });
    expect(onConflict).not.toHaveBeenCalled();
  });

  it.each([
    ["conflict", "El vehículo cambió mientras lo editaba."],
    ["not_found", "El vehículo ya no existe."],
  ])("un error %s muestra el aviso y llama a onConflict para recargar", async (kind, titulo) => {
    const onConflict = vi.fn();
    const { result } = renderHook(() => useActionInventarios());
    const error = new ServiceError(kind as never, titulo);

    await act(async () => {
      await result.current.run(() => Promise.reject(error), { onConflict });
    });

    expect(result.current.error).toBe(errorTitle(error));
    expect(onConflict).toHaveBeenCalledTimes(1);
  });

  it("un error sin permiso muestra el aviso pero no llama a onConflict", async () => {
    const onConflict = vi.fn();
    const { result } = renderHook(() => useActionInventarios());
    const error = new ServiceError("forbidden", "No tiene permiso para realizar esta acción.");

    await act(async () => {
      await result.current.run(() => Promise.reject(error), { onConflict });
    });

    expect(result.current.error).toBe(errorTitle(error));
    expect(onConflict).not.toHaveBeenCalled();
  });

  it("un error que no es ServiceError también muestra un aviso", async () => {
    const { result } = renderHook(() => useActionInventarios());
    const error = new Error("Falla simulada");

    await act(async () => {
      await result.current.run(() => Promise.reject(error));
    });

    expect(result.current.error).toBe(errorTitle(error));
    expect(result.current.fieldErrors).toEqual({});
  });

  it("una nueva ejecución y reset limpian los errores anteriores", async () => {
    const { result } = renderHook(() => useActionInventarios());
    const error = new ServiceError("validation", "Revise los datos.", { vin: "VIN repetido." });

    await act(async () => {
      await result.current.run(() => Promise.reject(error));
    });
    expect(result.current.fieldErrors).toEqual({ vin: "VIN repetido." });

    await act(async () => {
      await result.current.run(async () => {});
    });
    expect(result.current.fieldErrors).toEqual({});

    await act(async () => {
      await result.current.run(() => Promise.reject(new ServiceError("conflict", "Conflicto simulado.")));
    });
    expect(result.current.error).not.toBeNull();

    act(() => result.current.reset());
    expect(result.current.error).toBeNull();
    expect(result.current.fieldErrors).toEqual({});
  });
});

// ---------------- useAction (ventas) ----------------
describe("useAction (ventas)", () => {
  it("si la tarea sale bien regresa su resultado", async () => {
    const { result } = renderHook(() => useActionVentas());

    let valor: unknown;
    await act(async () => {
      valor = await result.current.run(async () => ({ id: "s-1" }));
    });

    expect(valor).toEqual({ id: "s-1" });
    expect(result.current.busy).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it("marca busy mientras la tarea está en curso", async () => {
    const tarea = diferido<string>();
    const { result } = renderHook(() => useActionVentas());

    let promesa!: Promise<unknown>;
    act(() => {
      promesa = result.current.run(() => tarea.promise);
    });
    expect(result.current.busy).toBe(true);

    await act(async () => {
      tarea.resolve("listo");
      await promesa;
    });
    expect(result.current.busy).toBe(false);
  });

  it("si falla con un Error regresa null y muestra su mensaje", async () => {
    const { result } = renderHook(() => useActionVentas());

    let valor: unknown = "sin cambiar";
    await act(async () => {
      valor = await result.current.run(() => Promise.reject(new Error("La venta ya fue cancelada.")));
    });

    expect(valor).toBeNull();
    expect(result.current.error).toBe("La venta ya fue cancelada.");
  });

  it("si falla con algo que no es Error muestra el mensaje genérico", async () => {
    const { result } = renderHook(() => useActionVentas());

    await act(async () => {
      await result.current.run(() => Promise.reject("texto suelto"));
    });

    expect(result.current.error).toBe("No fue posible completar la operación.");
  });

  it("setError permite poner o quitar el aviso y una nueva ejecución lo limpia", async () => {
    const { result } = renderHook(() => useActionVentas());

    act(() => result.current.setError("Aviso manual"));
    expect(result.current.error).toBe("Aviso manual");

    await act(async () => {
      await result.current.run(async () => "ok");
    });
    expect(result.current.error).toBeNull();
  });
});

// ---------------- useNow ----------------
const versionesNow: [string, () => number][] = [
  ["inventarios", useNowInventarios],
  ["ventas", useNowVentas],
];

describe.each(versionesNow)("useNow (%s)", (_modulo, useNow) => {
  const INICIO = Date.parse("2026-12-07T15:00:00.000Z");

  function relojFalso() {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
    vi.setSystemTime(INICIO + 400); // 400 ms después del segundo exacto
  }

  it("entrega la hora actual redondeada al segundo", () => {
    relojFalso();
    const { result } = renderHook(() => useNow());

    expect(result.current).toBe(INICIO);
  });

  it("avanza cada segundo", () => {
    relojFalso();
    const { result } = renderHook(() => useNow());

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current).toBe(INICIO + 1000);

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(result.current).toBe(INICIO + 3000);
  });

  it("varias pantallas comparten un solo reloj, que se detiene cuando ya nadie lo usa", () => {
    relojFalso();
    const primera = renderHook(() => useNow());
    const segunda = renderHook(() => useNow());

    expect(vi.getTimerCount()).toBe(1);

    primera.unmount();
    expect(vi.getTimerCount()).toBe(1);

    segunda.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
