import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Principio 2: cada módulo se consume solo por sus barrels.
//   @/features/<feature>         -> API client-safe (index.ts)
//   @/features/<feature>/server  -> API solo-servidor (server.ts)
//   @/lib  y  @/lib/server       -> mismo patrón para utilidades compartidas
//   @/components/ui              -> primitivos de UI
// Dentro de un módulo se usan rutas relativas.
const barrelPatterns = [
  {
    regex: "^@/features/[^/]+/(?!server$).+",
    message: "Importa desde el barrel: @/features/<feature> o @/features/<feature>/server.",
  },
  {
    regex: "^@/lib/(?!server$).+",
    message: "Importa desde el barrel: @/lib (client-safe) o @/lib/server (solo servidor).",
  },
  {
    regex: "^@/components/ui/.+",
    message: "Importa desde el barrel: @/components/ui.",
  },
  {
    regex: "^@/generated/prisma(?!/client$)",
    message: "Usa @/generated/prisma/client (solo en queries/actions o tipos).",
  },
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "no-restricted-imports": ["error", { patterns: barrelPatterns }],
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    },
  },
  {
    // Principio 4: solo queries y actions tocan la base de datos.
    files: ["app/**", "components/**", "features/*/components/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            ...barrelPatterns,
            { regex: "^@/generated/prisma", message: "Los componentes no acceden a Prisma." },
          ],
        },
      ],
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "generated/**"]),
]);

export default eslintConfig;
