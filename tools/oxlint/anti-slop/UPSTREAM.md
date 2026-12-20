# Vendored anti-slop Oxlint plugin

Source: [dmmulroy/anti-slop](https://github.com/dmmulroy/anti-slop), installed via the
`install-anti-slop` skill bundle pinned at commit `63dbb09f73438e550a6991dc6d778f979ffbf183`
(recorded in `skills-lock.json`). The copied assets match that bundle byte for byte; no local
edits have been made to the vendored files.

Entry point: `tools/oxlint/anti-slop/index.ts` (generic plugin). The opt-in
`tools/oxlint/anti-slop/effect/index.ts` plugin is present but not registered: this project does
not declare `effect` in `package.json`.

## Local configuration (outside the vendored directory)

- Registered in `vite.config.ts` under `lint.jsPlugins` as `{ name: "anti-slop", specifier: "./tools/oxlint/anti-slop/index.ts" }`.
- All 18 generic rules plus the native companion `oxc/no-accumulating-spread` are enabled at `"error"`.
- `tools/oxlint/anti-slop/**`, agent tooling directories, generated shadcn files (`components/ui/**`), and build output are excluded from lint and format.
- The separate project-local rule `lint/no-null-ternary.js` (`thinker/no-null-ternary`) is independent of anti-slop.

## Intentional deviations

None inside the vendored tree. Application code was adapted to satisfy the rules rather than
suppressing them: spacing was autofixed with `pnpm lint --fix`, and `pages/login.tsx` plus
`routes/api/games/[id].ts` were refactored to parse at the boundary and avoid `unknown`/widened
parameter types.

## Updating

Re-fetch the anti-slop skill assets at a verified commit, compare against this revision, and
port changes per the skill's update procedure. Keep this record current.
