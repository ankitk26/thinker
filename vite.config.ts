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
    jsPlugins: [
      "./lint/no-null-ternary.js",
      { name: "anti-slop", specifier: "./tools/oxlint/anti-slop/index.ts" },
      "@shadcn/lint",
    ],
    rules: {
      "thinker/no-null-ternary": "error",
      "oxc/no-accumulating-spread": "error",
      "shadcn/no-raw-colors": "error",
      "shadcn/no-restyle": [
        "error",
        {
          allow: ["layout"],
          contracts: [
            // The puzzle log colors and shapes buttons by game-result status
            // (day cells, today ring) and sizes their labels; the Button
            // variants can't express those states. Heights, vertical padding,
            // borders, and motion stay component-owned; pages may widen
            // horizontal padding (nav pills).
            { pattern: "^Button$", allow: ["layout", "typography", "px-*", "color", "shape"] },
            // Day-marking toggles carry status colors, like the day cells.
            { pattern: "^Toggle$", allow: ["layout", "color"] },
            { pattern: "^ToggleGroupItem$", allow: ["layout", "typography"] },
            // Cards and the empty state set their internal rhythm per screen.
            { pattern: "^Card$", allow: ["layout", "spacing"] },
            { pattern: "^CardContent$", allow: ["layout", "spacing"] },
            { pattern: "^Empty$", allow: ["layout", "spacing"] },
            // The search input clears room for its leading/trailing icons.
            { pattern: "^Input$", allow: ["layout", "spacing"] },
            // The account avatar is the app's one solid-primary identity chip.
            { pattern: "^AvatarFallback$", allow: ["layout", "color", "typography"] },
            // The destructive sign-out item.
            { pattern: "^DropdownMenuItem$", allow: ["layout", "color"] },
            // GameLink is behavior-only by design; usage sites own the styling.
            {
              pattern: "^GameLink$",
              allow: ["layout", "typography", "color", "shape", "motion"],
            },
          ],
        },
      ],
      "shadcn/no-arbitrary-values": ["error", { allow: ["layout"] }],
      "anti-slop/no-array-filter-map": "error",
      "anti-slop/no-reduce-accumulator-copy": "error",
      "anti-slop/no-chained-type-assertions": "error",
      "anti-slop/no-conditional-empty-object-spread": "error",
      "anti-slop/no-known-value-widening": "error",
      "anti-slop/no-module-mocking": "error",
      "anti-slop/no-object-parameters": "error",
      "anti-slop/no-reflect-apply": "error",
      "anti-slop/no-reflect-get": "error",
      "anti-slop/no-runtime-typeof": "error",
      "anti-slop/no-shape-in-symbol-names": "error",
      "anti-slop/no-unknown-parameters": "error",
      "anti-slop/no-unknown-returns": "error",
      "anti-slop/no-unknown-type-aliases": "error",
      "anti-slop/no-unsafe-dictionary-type": "error",
      "anti-slop/no-widen-then-assert": "error",
      "anti-slop/require-readable-spacing": "error",
      "anti-slop/require-safety-comment-for-type-assertion": "error",
    },
    env: cloudflare.env,
    ignorePatterns: [
      ...cloudflare.ignorePatterns,
      ".agent/**",
      ".agents/**",
      ".claude/**",
      ".codex/**",
      ".continue/**",
      ".cursor/**",
      ".gemini/**",
      ".opencode/**",
      ".pi/**",
      ".roo/**",
      ".windsurf/**",
      "tools/oxlint/anti-slop/**",
      "**/components/ui/**",
      "**/dist/**",
      "**/.void/**",
      "**/.wrangler/**",
      "**/.cloudflare/**",
    ],
  },
  fmt: {
    ignorePatterns: [
      "db/migrations/meta/**",
      "**/components/ui/**",
      ".agent/**",
      ".agents/**",
      ".claude/**",
      ".codex/**",
      ".continue/**",
      ".cursor/**",
      ".gemini/**",
      ".opencode/**",
      ".pi/**",
      ".roo/**",
      ".windsurf/**",
      "tools/oxlint/anti-slop/**",
    ],
  },
  staged: {
    // Pre-commit: check formatting of staged files only (~0.4s). Mirrors the
    // fmt.ignorePatterns above so the hook never fails on files CI ignores.
    // Raw oxfmt (not `vp fmt`) to skip vite-plus boot cost and stay under 1s.
    "*.{ts,tsx,mts,cts,js,jsx,mjs,cjs,css}": () => "oxfmt --check !**/components/ui/**",
  },
  plugins: [tailwindcss(), voidPlugin(), voidReact({ react: { compiler: true } })],
});
