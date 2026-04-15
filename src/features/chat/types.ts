export type ProviderId =
  | "chatgpt"
  | "claude"
  | "gemini"
  | "perplexity"
  | "deepseek";

export type RouteMode = "auto" | "manual" | "parallel";

export type ChatRole = "user" | "supervisor" | "handoff";

export interface ProviderProfile {
  id: ProviderId;
  name: string;
  signInLabel: string;
  statusLabel: string;
  strengths: string[];
  summary: string;
  url: string;
}

export interface SupervisorRoute {
  fallbackProviderIds: ProviderId[];
  handoffPrompt: string;
  intentLabel: string;
  primaryProviderId: ProviderId;
  reason: string;
  responseStyle: string;
}

export interface ChatMessage {
  body: string;
  copyValue?: string;
  id: string;
  providerId?: ProviderId;
  role: ChatRole;
  title: string;
}

export interface WorkspaceInfo {
  activityLogFile: string;
  cacheDir: string;
  chunkDir: string;
  logDir: string;
  memoryDir: string;
  resumeContextFile: string;
  sessionFile: string;
  workspaceDir: string;
}

export interface WorkspaceSnapshot {
  draftPrompt: string;
  lastPrompt: string;
  messages: ChatMessage[];
  privateSession: boolean;
  routeMode: RouteMode;
  selectedProviderId: ProviderId;
}

export interface WorkspaceState {
  info: WorkspaceInfo;
  snapshot: WorkspaceSnapshot;
}
