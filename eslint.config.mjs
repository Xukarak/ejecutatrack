import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Salidas generadas de Playwright (reportes HTML/JS empaquetados, no código fuente).
    "playwright-report/**",
    "test-results/**",
    "blob-report/**",
    // Reporte de cobertura de Vitest (HTML/JS generado, no código fuente).
    "coverage/**",
  ]),
]);

export default eslintConfig;
