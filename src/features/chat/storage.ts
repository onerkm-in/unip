import type {
  WorkspaceInfo,
  WorkspaceSnapshot,
  WorkspaceState,
} from "@/features/chat/types";

const LOCAL_KEY = "unip.workspace";

const browserWorkspaceInfo: WorkspaceInfo = {
  activityLogFile: "localStorage:unip.activity-log",
  cacheDir: "browser:localStorage",
  chunkDir: "browser:localStorage",
  logDir: "browser:localStorage",
  memoryDir: "browser:localStorage",
  resumeContextFile: "localStorage:unip.resume-context",
  sessionFile: "localStorage:unip.workspace",
  workspaceDir: "browser:localStorage",
};

function isValidSnapshot(value: unknown): value is WorkspaceSnapshot {
  if (!value || typeof value !== "object") {
    return false;
  }
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.draftPrompt === "string" &&
    typeof obj.lastPrompt === "string" &&
    Array.isArray(obj.messages) &&
    typeof obj.privateSession === "boolean" &&
    (obj.routeMode === "auto" ||
      obj.routeMode === "manual" ||
      obj.routeMode === "parallel") &&
    typeof obj.selectedProviderId === "string"
  );
}

/** True when the Unip local server is serving this page. */
async function serverAvailable(): Promise<boolean> {
  try {
    const res = await fetch("/api/workspace", { method: "GET" });
    return res.ok;
  } catch {
    return false;
  }
}

async function fetchWorkspaceInfo(): Promise<WorkspaceInfo> {
  const res = await fetch("/api/workspace");
  const data = (await res.json()) as {
    workspaceDir: string;
    memoryDir: string;
    logDir: string;
    cacheDir: string;
    chunkDir: string;
    sessionFile: string;
    activityLogFile: string;
  };
  return {
    workspaceDir: data.workspaceDir,
    memoryDir: data.memoryDir,
    logDir: data.logDir,
    cacheDir: data.cacheDir,
    chunkDir: data.chunkDir,
    sessionFile: data.sessionFile,
    activityLogFile: data.activityLogFile,
    resumeContextFile: `${data.memoryDir}/resume-context.md`,
  };
}

export async function loadWorkspaceState(
  defaultSnapshot: WorkspaceSnapshot
): Promise<WorkspaceState> {
  // ── Server path (running via `node server/index.ts` or compiled binary) ──
  if (await serverAvailable()) {
    const [infoRes, sessionRes] = await Promise.all([
      fetchWorkspaceInfo(),
      fetch("/api/session"),
    ]);

    const raw: unknown = await sessionRes.json();
    const snapshot = isValidSnapshot(raw) ? raw : defaultSnapshot;
    return { info: infoRes, snapshot };
  }

  // ── Browser fallback (plain `npm run dev`) ────────────────────────────────
  const raw = window.localStorage.getItem(LOCAL_KEY);
  if (!raw) {
    return { info: browserWorkspaceInfo, snapshot: defaultSnapshot };
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    const snapshot = isValidSnapshot(parsed) ? parsed : defaultSnapshot;
    return { info: browserWorkspaceInfo, snapshot };
  } catch {
    return { info: browserWorkspaceInfo, snapshot: defaultSnapshot };
  }
}

export async function saveWorkspaceState(
  snapshot: WorkspaceSnapshot
): Promise<WorkspaceInfo> {
  // ── Server path ───────────────────────────────────────────────────────────
  if (await serverAvailable()) {
    await fetch("/api/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(snapshot),
    });
    return fetchWorkspaceInfo();
  }

  // ── Browser fallback ──────────────────────────────────────────────────────
  window.localStorage.setItem(LOCAL_KEY, JSON.stringify(snapshot));
  return browserWorkspaceInfo;
}
