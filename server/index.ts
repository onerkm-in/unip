/**
 * Unip local server
 *
 * Serves the bundled frontend and exposes a small REST API for
 * session/settings persistence.
 *
 * Dev mode (TypeScript, live dist/):
 *   node --experimental-strip-types server/index.ts
 *
 * Binary mode (compiled single exe):
 *   npm run package:win   →  produces unip.exe
 */

import { exec, execFile } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import net from "node:net";
import { basename, dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { assets } from "./assets.gen.ts";

// ── Binary detection ───────────────────────────────────────────────────────

// pkg injects process.pkg when running as a compiled binary.
const IS_BINARY = !!(process as Record<string, unknown>).pkg;

// ── Paths ──────────────────────────────────────────────────────────────────

const BASE_DIR: string = (() => {
  if (IS_BINARY) {
    // Binary: place unip-support/ beside the .exe
    return dirname(process.execPath);
  }
  try {
    const fileDir = dirname(fileURLToPath(import.meta.url));
    // Dev: file is at server/index.ts — step up one level to project root
    return basename(fileDir) === "server" ? dirname(fileDir) : fileDir;
  } catch {
    return process.cwd();
  }
})();

const WORKSPACE_DIR = join(BASE_DIR, "unip-support");
const MEMORY_DIR = join(WORKSPACE_DIR, "memory");
const LOG_DIR = join(WORKSPACE_DIR, "logs");
const CACHE_DIR = join(WORKSPACE_DIR, "cache");
const CHUNK_DIR = join(WORKSPACE_DIR, "chunks");
const SESSION_FILE = join(MEMORY_DIR, "session.json");
const SETTINGS_FILE = join(MEMORY_DIR, "settings.json");
const ACTIVITY_LOG = join(LOG_DIR, "activity.log");
const DIST_DIR = join(BASE_DIR, "dist");

// ── Workspace initialisation ───────────────────────────────────────────────

function ensureWorkspace() {
  for (const dir of [
    WORKSPACE_DIR,
    MEMORY_DIR,
    LOG_DIR,
    CACHE_DIR,
    CHUNK_DIR,
  ]) {
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
  }
}

// ── Activity log ───────────────────────────────────────────────────────────

function log(kind: string, message: string) {
  const entry = `${JSON.stringify({ ts: Date.now(), kind, message })}\n`;
  try {
    appendFileSync(ACTIVITY_LOG, entry);
  } catch {
    /* best-effort */
  }
}

// ── Dynamic port ───────────────────────────────────────────────────────────

function findFreePort(start = 1420): Promise<number> {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.on("error", () => resolve(findFreePort(start + 1)));
    srv.listen(start, "127.0.0.1", () => {
      const { port } = srv.address() as net.AddressInfo;
      srv.close(() => resolve(port));
    });
  });
}

// ── Open browser (Chrome > Edge > system default) ─────────────────────────

function openBrowser(url: string) {
  if (process.platform === "win32") {
    const chromePaths = [
      join(
        process.env.ProgramFiles ?? "C:\\Program Files",
        "Google\\Chrome\\Application\\chrome.exe"
      ),
      join(
        process.env["ProgramFiles(x86)"] ?? "C:\\Program Files (x86)",
        "Google\\Chrome\\Application\\chrome.exe"
      ),
      join(
        process.env.LOCALAPPDATA ?? "",
        "Google\\Chrome\\Application\\chrome.exe"
      ),
    ];
    const edgePaths = [
      join(
        process.env.ProgramFiles ?? "C:\\Program Files",
        "Microsoft\\Edge\\Application\\msedge.exe"
      ),
      join(
        process.env["ProgramFiles(x86)"] ?? "C:\\Program Files (x86)",
        "Microsoft\\Edge\\Application\\msedge.exe"
      ),
      join(
        process.env.LOCALAPPDATA ?? "",
        "Microsoft\\Edge\\Application\\msedge.exe"
      ),
    ];

    const found = chromePaths.find(existsSync) ?? edgePaths.find(existsSync);

    if (found) {
      execFile(found, ["--new-window", url], (err) => {
        if (err) {
          console.error("Browser launch failed, falling back:", err.message);
          exec(`start "" "${url}"`);
        }
      });
      return;
    }

    exec(`start "" "${url}"`, (err) => {
      if (err) {
        console.error("Could not open browser:", err.message);
      }
    });
    return;
  }

  const cmd =
    process.platform === "darwin" ? `open "${url}"` : `xdg-open "${url}"`;
  exec(cmd, (err) => {
    if (err) {
      console.error("Could not open browser:", err.message);
    }
  });
}

// ── MIME types ─────────────────────────────────────────────────────────────

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain",
};

function getMime(filePath: string): string {
  return MIME[extname(filePath).toLowerCase()] ?? "application/octet-stream";
}

// ── Workspace info ─────────────────────────────────────────────────────────

function workspaceInfo() {
  return {
    workspaceDir: WORKSPACE_DIR,
    memoryDir: MEMORY_DIR,
    logDir: LOG_DIR,
    cacheDir: CACHE_DIR,
    chunkDir: CHUNK_DIR,
    sessionFile: SESSION_FILE,
    settingsFile: SETTINGS_FILE,
    activityLogFile: ACTIVITY_LOG,
  };
}

// ── Host validation (DNS-rebinding guard) ──────────────────────────────────

function isValidHost(req: IncomingMessage): boolean {
  const host = (req.headers.host ?? "").split(":")[0].toLowerCase();
  return host === "localhost" || host === "127.0.0.1";
}

// ── Request body helper (with size limit) ─────────────────────────────────

const MAX_BODY = 1 * 1024 * 1024; // 1 MB

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    req.on("data", (c: Buffer) => {
      totalBytes += c.byteLength;
      if (totalBytes > MAX_BODY) {
        req.destroy();
        reject(new Error("Request body exceeds 1 MB limit"));
        return;
      }
      chunks.push(c);
    });

    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

// ── Static file serving (filesystem + embedded asset fallback) ────────────

function serveStatic(urlPath: string, res: ServerResponse): boolean {
  const relPath = urlPath === "/" ? "/index.html" : urlPath;

  // ── Filesystem mode (dev / server with dist/ on disk) ──────────────────
  if (existsSync(DIST_DIR)) {
    const resolvedDist = resolve(DIST_DIR);
    const filePath = resolve(join(DIST_DIR, relPath));

    // Path-traversal guard
    if (filePath !== resolvedDist && !filePath.startsWith(resolvedDist + sep)) {
      res.writeHead(403, { "Content-Type": "text/plain" });
      res.end("Forbidden");
      return true;
    }

    if (!existsSync(filePath)) {
      // SPA fallback
      const index = resolve(join(DIST_DIR, "index.html"));
      if (!existsSync(index)) {
        return false;
      }
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      });
      res.end(readFileSync(index));
      return true;
    }

    const isHtml = extname(filePath).toLowerCase() === ".html";
    res.writeHead(200, {
      "Content-Type": getMime(filePath),
      "Cache-Control": isHtml
        ? "no-store"
        : "public, max-age=31536000, immutable",
    });
    res.end(readFileSync(filePath));
    return true;
  }

  // ── Embedded asset mode (compiled binary — no dist/ on disk) ───────────
  const entry = assets[relPath] ?? assets["/index.html"];
  if (!entry) {
    return false;
  }

  const isHtml = entry.mime.startsWith("text/html");
  const body =
    entry.encoding === "base64"
      ? Buffer.from(entry.content, "base64")
      : Buffer.from(entry.content, "utf8");

  res.writeHead(200, {
    "Content-Type": entry.mime,
    "Cache-Control": isHtml
      ? "no-store"
      : "public, max-age=31536000, immutable",
  });
  res.end(body);
  return true;
}

// ── Route handlers ────────────────────────────────────────────────────────

function handleWorkspace(_req: IncomingMessage, res: ServerResponse) {
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify(workspaceInfo()));
}

function handleReveal(_req: IncomingMessage, res: ServerResponse) {
  if (process.platform === "win32") {
    exec(`explorer "${WORKSPACE_DIR}"`, (err) => {
      if (err) {
        console.error("Could not open Explorer:", err.message);
      }
    });
  } else if (process.platform === "darwin") {
    exec(`open "${WORKSPACE_DIR}"`);
  } else {
    exec(`xdg-open "${WORKSPACE_DIR}"`);
  }
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ ok: true }));
}

async function handleSession(req: IncomingMessage, res: ServerResponse) {
  if (req.method === "GET") {
    if (!existsSync(SESSION_FILE)) {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end("null");
      return;
    }
    log("session_loaded", "Session loaded.");
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(readFileSync(SESSION_FILE, "utf8"));
    return;
  }
  if (req.method === "POST") {
    const body = await readBody(req);
    writeFileSync(SESSION_FILE, body, "utf8");
    log("session_saved", "Session saved.");
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true }));
  }
}

async function handleSettings(req: IncomingMessage, res: ServerResponse) {
  if (req.method === "GET") {
    if (!existsSync(SETTINGS_FILE)) {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end("null");
      return;
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(readFileSync(SETTINGS_FILE, "utf8"));
    return;
  }
  if (req.method === "POST") {
    const body = await readBody(req);
    writeFileSync(SETTINGS_FILE, body, "utf8");
    log("settings_saved", "Settings saved.");
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true }));
  }
}

// ── HTTP handler ───────────────────────────────────────────────────────────

async function handleRequest(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? "/", "http://localhost");
  const path = url.pathname;

  if (!isValidHost(req)) {
    res.writeHead(400, { "Content-Type": "text/plain" });
    res.end("Bad Request");
    return;
  }

  res.setHeader("Access-Control-Allow-Origin", "null");

  if (path === "/api/workspace" && req.method === "GET") {
    return handleWorkspace(req, res);
  }
  if (path === "/api/reveal" && req.method === "POST") {
    return handleReveal(req, res);
  }
  if (path === "/api/session") {
    return await handleSession(req, res);
  }
  if (path === "/api/settings") {
    return await handleSettings(req, res);
  }

  if (!serveStatic(path, res)) {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not found");
  }
}

// ── Bootstrap ─────────────────────────────────────────────────────────────
// Wrapped in async main() so the file can be compiled to CJS by esbuild
// (top-level await is ESM-only and not supported by pkg's bundling step).

async function main() {
  ensureWorkspace();
  log("app_start", "Unip starting.");

  const port = await findFreePort(1420);
  const serverUrl = `http://localhost:${port}`;

  const server = createServer((req, res) => {
    handleRequest(req, res).catch((err: Error) => {
      console.error(err);
      res.writeHead(500);
      res.end("Internal error");
    });
  });

  server.listen(port, "127.0.0.1", () => {
    console.log(`\nUnip  →  ${serverUrl}\n`);
    log("server_ready", `Listening on port ${port}.`);
    openBrowser(serverUrl);
  });
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
