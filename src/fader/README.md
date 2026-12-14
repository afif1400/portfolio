# Fader UI source

These files are copied unchanged from the Fader UI repository
(`github.com/afif1400/faderui`, `apps/web`, commit `9fb41d3`), the same source
its registry serves. They keep their original paths, and the `@/` import alias
points at this folder (see `vite.config.ts` and `tsconfig.json`).

To update a component, copy the newer file over the one here, or run
`npx shadcn@latest add https://faderui.pages.dev/r/<name>.json` and move the
result into this folder. Fader UI is MIT licensed; see `LICENSE`.

Site styling is applied from outside, through each component's `className`
and the color tokens in `src/styles.css`.
