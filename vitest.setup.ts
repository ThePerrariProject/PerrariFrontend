import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

// Limpia la pantalla simulada después de cada prueba para que ninguna dependa de otra.
afterEach(() => {
  cleanup();
});