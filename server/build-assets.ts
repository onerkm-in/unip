/**
 * Reads the Vite dist/ output and writes server/assets.gen.ts —
 * an in-memory map of every file's content so the server can serve
 * the frontend from a single compiled binary without reading from disk.
 *
 * Run after `npm run build`:
 *   node --experimental-strip-types server/build-assets.ts
 */

import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const DIST_DIR = join(__dirname, "../dist");
const OUT_FILE = join(__dirname, "assets.gen.ts");

const BINARY_EXTS = new Set([
  ".png",
  ".ico",
  ".woff",
  ".woff2",
  ".jpg",
  ".jpeg",
  ".gif",
]);

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain",
};

interface AssetEntry {
  content: string;
  encoding: "base64" | "utf8";
  mime: string;
}
const map: Record<string, AssetEntry> = {};

function walk(dir: string) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      walk(full);
      continue;
    }

    const ext = extname(name).toLowerCase();
    const key = `/${relative(DIST_DIR, full).replace(/\\/g, "/")}`;
    const binary = BINARY_EXTS.has(ext);
    const content = binary
      ? readFileSync(full).toString("base64")
      : readFileSync(full, "utf8");

    map[key] = {
      content,
      encoding: binary ? "base64" : "utf8",
      mime: MIME[ext] ?? "application/octet-stream",
    };
  }
}

walk(DIST_DIR);

const lines = Object.entries(map)
  .map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`)
  .join(",\n");

const output = `\
// AUTO-GENERATED — do not edit.
// Regenerate with:  node --experimental-strip-types server/build-assets.ts
export const assets: Record<string, { content: string; encoding: "base64" | "utf8"; mime: string }> = {
${lines}
};
`;

writeFileSync(OUT_FILE, output, "utf8");
console.log(
  `assets.gen.ts written — ${Object.keys(map).length} files embedded.`
);
