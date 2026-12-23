<!--injected-by-void-v1.18.1-->

## Void

- This project uses [Void](https://void.cloud), a full-stack Vite framework for Cloudflare Workers with file-based API routing, server-rendered pages, and typed backend services.
- Use Void's CLI and typed APIs. Before working with Void, read the relevant Markdown docs in `node_modules/void/docs/`; start with `guide/quickstart.md` for setup and `reference/cli.md` for commands.

<!--/injected-by-void-->

## Design-system lint

- After making UI changes, run `pnpm lint` and fix all errors — it includes `@shadcn/lint`, which enforces the Tailwind design system defined in `pages/style.css`.
- Never use raw colors (e.g. `bg-pink-500`) or ad-hoc opacity suffixes on theme colors; use the tokens in `pages/style.css` (`--chart-*`, `--hairline*`, `--wash-*`, `--tint-*`, `--foreground-dim`, `--faint`). The linter error will suggest the nearest theme token.
- Components under `components/ui/**` are lint-ignored; they carry layout only — skin lives in `pages/style.css`.
