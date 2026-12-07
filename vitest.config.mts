import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

// Zona horaria fija: las pruebas con fechas dan lo mismo en cualquier computadora.
process.env.TZ = "America/Mexico_City";

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["app/**/*.{ts,tsx,js,jsx}"],
      exclude: ["**/*.d.ts"],
    },
  },
});