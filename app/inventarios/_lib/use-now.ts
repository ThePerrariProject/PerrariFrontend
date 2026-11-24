"use client";

import { useSyncExternalStore } from "react";

// Un solo reloj compartido: avanza cada segundo mientras haya al menos una pantalla que lo use.
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!timer) timer = setInterval(() => listeners.forEach((l) => l()), 1000);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

const snapshot = () => Math.floor(Date.now() / 1000) * 1000;

/**
 * Hora actual en milisegundos, redondeada al segundo y actualizada cada segundo.
 * Sirve para las cuentas regresivas de los bloqueos. En el servidor devuelve 0 (no hay hora que mostrar).
 */
export function useNow(): number {
  return useSyncExternalStore(subscribe, snapshot, () => 0);
}
