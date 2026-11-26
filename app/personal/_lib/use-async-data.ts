"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Carga datos asíncronos y avisa cuándo está cargando.
 * - `key` identifica la consulta: cuando cambia, se vuelve a cargar.
 * - Conserva los datos anteriores mientras llegan los nuevos.
 * - Ignora respuestas viejas si la consulta cambió antes de que llegaran.
 */
export function useAsyncData<T>(load: () => Promise<T>, key: string) {
  const [tick, setTick] = useState(0);
  const fullKey = `${key}#${tick}`;
  const [state, setState] = useState<{ key: string; data?: T; error?: unknown } | null>(null);

  useEffect(() => {
    let cancelled = false;
    load().then(
      (data) => {
        if (!cancelled) setState({ key: fullKey, data });
      },
      (error: unknown) => {
        if (!cancelled) setState({ key: fullKey, error });
      },
    );
    return () => {
      cancelled = true;
    };
    // `load` cambia en cada render; la consulta se identifica solo con `key`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fullKey]);

  const settled = state?.key === fullKey;
  const reload = useCallback(() => setTick((t) => t + 1), []);

  return {
    data: state?.data,
    error: settled ? state?.error : undefined,
    loading: !settled,
    reload,
  };
}
