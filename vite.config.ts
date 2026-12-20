import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import cloudflare from "@cloudflare/oxlint-config/vite-plus";
import { defineConfig } from "vite-plus";
import { voidPlugin } from "void";
import { voidReact } from "@void/react/plugin";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
  lint: {
    options: { typeAware: true, typeCheck: true },
    extends: [cloudflare],
    jsPlugins: ["./lint/no-null-ternary.js"],
    rules: { "thinker/no-null-ternary": "error" },
    env: cloudflare.env,
    ignorePatterns: [
      ...cloudflare.ignorePatterns,
      "**/components/ui/**",
      "**/dist/**",
      "**/.void/**",
      "**/.wrangler/**",
      "**/.cloudflare/**",
    ],
  },
  fmt: {
    ignorePatterns: ["db/migrations/meta/**", "**/components/ui/**"],
  },
  plugins: [tailwindcss(), voidPlugin(), voidReact({ react: { compiler: true } })],
});
