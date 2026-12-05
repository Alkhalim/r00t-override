import { cpSync, copyFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL(".", import.meta.url));

export default {
  root,
  base: "./",
  build: {
    target: "es2022",
    lib: {
      entry: resolve(root, "src/ui.ts"),
      name: "RootOverride",
      formats: ["iife"],
      fileName: () => "game.js",
    },
    outDir: "dist",
    emptyOutDir: true,
  },
  plugins: [
    {
      name: "playable-static-shell",
      transformIndexHtml: {
        order: "pre",
        handler(html, ctx) {
          return ctx.server
            ? html.replace(
                '<script defer src="./game.js"></script>',
                '<script type="module" src="./src/ui.ts"></script>',
              )
            : html;
        },
      },
      writeBundle() {
        copyFileSync(resolve(root, "dist/game.js"), resolve(root, "game.js"));
        for (const name of ["index.html", "styles.css"])
          copyFileSync(resolve(root, name), resolve(root, "dist", name));
        cpSync(resolve(root, "art"), resolve(root, "dist/art"), {
          recursive: true,
        });
      },
    },
  ],
};
