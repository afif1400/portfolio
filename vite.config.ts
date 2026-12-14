import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

// `vite build --mode preview` builds the private review copy: it adds one meta
// tag that the review host asks for. The production build leaves it out.
function previewMeta(enabled: boolean): Plugin {
  return {
    name: "preview-meta",
    transformIndexHtml(html) {
      if (!enabled) return html;
      const tag =
        '<meta name="claude:search" content="Personal portfolio site of Afif Ahmed, a senior software engineer building AI agents. A single page with work history, open-source projects, writing topics and contact links, in a charcoal and bone editorial style. It has small animations, optional interface sounds, a command palette and hidden Easter eggs." />';
      return html.replace("</title>", `</title>\n    ${tag}`);
    },
  };
}

export default defineConfig(({ mode }) => ({
  base: "./",
  plugins: [react(), tailwindcss(), previewMeta(mode === "preview")],
  // Fader UI's source imports its own files as "@/...". They live in src/fader.
  resolve: { alias: { "@": decodeURIComponent(new URL("./src/fader", import.meta.url).pathname) } },
  build: { target: "es2022", assetsInlineLimit: 0 },
}));
