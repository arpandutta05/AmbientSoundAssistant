import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
export default defineConfig({
  base: "./",
  plugins: [
    react(),
    {
      name: "offline-shell",
      apply: "build",
      writeBundle({ dir }) {
        const files = readdirSync(dir, { recursive: true, withFileTypes: true })
          .filter((f) => f.isFile() && f.name !== "sw.js")
          .map((f) =>
            join(f.parentPath, f.name)
              .slice(dir.length + 1)
              .replaceAll("\\", "/"),
          );
        const hash = createHash("sha256");
        for (const f of files) hash.update(readFileSync(join(dir, f)));
        const template = readFileSync("worker.js", "utf8");
        writeFileSync(
          join(dir, "sw.js"),
          template
            .replace(
              "__VERSION__",
              hash.update(template).digest("hex").slice(0, 16),
            )
            .replace('"__FILES__"', JSON.stringify(files))
            .replace("'__FILES__'", JSON.stringify(files)),
        );
      },
    },
  ],
  build: { assetsInlineLimit: 0 },
});
