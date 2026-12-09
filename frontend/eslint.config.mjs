import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypeScript,
  globalIgnores(["dist/**"]),
  {
    linterOptions: { noInlineConfig: true },
  },
  {
    files: ["**/*.{ts,tsx,mts,cts}"],
    rules: {
      "@typescript-eslint/ban-ts-comment": ["error", {
        "ts-expect-error": true,
        "ts-ignore": true,
        "ts-nocheck": true,
      }],
    },
  },
]);
