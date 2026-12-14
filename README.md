# Afif Ahmed, portfolio site

One page: intro, work, projects, what I write about, contact.
Vite, React, TypeScript, Tailwind CSS v4 and Motion. Fonts are self-hosted.

## Run it

```sh
npm install
npm run dev      # local preview
npm run build    # production build in dist/
```

`npm run build:preview` builds the private review copy (one extra meta tag).

## Where things live

- `src/content.ts`: every word on the page. Edit copy here.
- `src/styles.css`: the bone and charcoal palettes and the type.
- `src/fader/`: Fader UI's own source files, copied unchanged from the faderui repo
  (see the README there). Imports that start with `@/` point at this folder.
  The page uses its CopyButton, MagneticButton, RollingCounter, SpotlightCard,
  StatusDot, Toggle, Dialog, Command and Toast, its sound system and its motion tokens.
- `src/components/`: this site's own pieces. The command palette and the release gate
  are built on Fader UI's Dialog and Command. The link magnet, the scroll reveals and
  the "curious" word are plain Motion, since Fader UI has no matching component.

Fader UI is built on `@ui-sdk/react` and `@ui-sdk/core` (beta), so both are dependencies,
and `motion` is pinned to the version Fader UI uses.

## Easter eggs

1. Type `curious` anywhere, or press the word in the intro: the palette flips.
2. The Konami code (or the hidden `release` command) runs a mock release gate.
3. The hidden `tutorial` command in the palette.
4. `curious()` in the browser console.

Found eggs are counted in the footer and kept in `localStorage`.
