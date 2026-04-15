import {
  ArrowRight,
  Compass,
  HardDriveDownload,
  ShieldCheck,
} from "lucide-react";

import { getProviderProfile } from "@/features/chat/provider-directory";
import type {
  RouteMode,
  SupervisorRoute,
  WorkspaceInfo,
} from "@/features/chat/types";
import { pathBasename } from "@/lib/utils";

export function SupervisorPanel({
  queryCount,
  route,
  routeMode,
  privateSession,
  storageStatus,
  workspaceInfo,
}: {
  queryCount: number;
  route: SupervisorRoute;
  routeMode: RouteMode;
  privateSession: boolean;
  storageStatus: "error" | "loading" | "ready";
  workspaceInfo: WorkspaceInfo | null;
}) {
  const primaryProvider = getProviderProfile(route.primaryProviderId);
  const routeLaneCount = 1 + route.fallbackProviderIds.length;
  const workspaceName = workspaceInfo
    ? pathBasename(workspaceInfo.workspaceDir)
    : undefined;

  let workspaceLabel = "Workspace unavailable";
  if (storageStatus === "ready") {
    workspaceLabel = workspaceName ?? "Support folder ready";
  } else if (storageStatus === "loading") {
    workspaceLabel = "Preparing local workspace";
  }

  return (
    <aside className="flex flex-col gap-3">
      {/* Supervisor action card */}
      <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 text-zinc-100">
        <div className="mb-3 flex items-center gap-2">
          <span className="h-3.5 w-0.5 shrink-0 rounded-full bg-emerald-400" />
          <Compass className="size-3.5 text-zinc-600" />
          <p className="font-semibold text-[10px] text-zinc-400 uppercase tracking-[0.2em]">
            Supervisor Action
          </p>
        </div>

        <h2 className="font-semibold text-base text-white leading-snug">
          {route.intentLabel}
        </h2>

        <div className="mt-2.5 flex items-center gap-2 text-sm text-zinc-300">
          <ArrowRight className="size-3.5 shrink-0 text-amber-300" />
          <span>
            {routeMode === "auto"
              ? `${primaryProvider.name} selected`
              : `${primaryProvider.name} — manual lock`}
          </span>
        </div>

        <p className="mt-2.5 text-[13px] text-zinc-500 leading-relaxed">
          {route.reason}
        </p>
      </div>

      {/* Metrics card */}
      <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 text-zinc-100">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-0.5 shrink-0 rounded-full bg-emerald-400" />
            <p className="font-semibold text-[10px] text-zinc-400 uppercase tracking-[0.2em]">
              Chat Metrics
            </p>
          </div>
          <span className="rounded-md border border-white/[0.06] bg-white/[0.04] px-2 py-0.5 text-[10px] text-zinc-500 uppercase tracking-[0.15em]">
            Live
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-4">
            <p className="font-bold text-4xl text-emerald-300 tabular-nums">
              {queryCount}
            </p>
            <p className="mt-1.5 font-semibold text-[10px] text-zinc-600 uppercase tracking-[0.15em]">
              Total Queries
            </p>
          </div>
          <div className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-4">
            <p className="font-bold text-4xl text-amber-200 tabular-nums">
              {routeLaneCount}
            </p>
            <p className="mt-1.5 font-semibold text-[10px] text-zinc-600 uppercase tracking-[0.15em]">
              Route Lanes
            </p>
          </div>
        </div>

        {/* Support folder */}
        <div className="mt-3 rounded-lg border border-white/[0.06] bg-black/20 p-3">
          <div className="mb-1.5 flex items-center gap-2">
            <HardDriveDownload className="size-3.5 text-zinc-600" />
            <p className="font-semibold text-[10px] text-zinc-500 uppercase tracking-[0.15em]">
              Support Folder
            </p>
          </div>
          <p className="text-xs text-zinc-300">{workspaceLabel}</p>
          {workspaceInfo ? (
            <p className="mt-1 break-all text-[11px] text-zinc-600 leading-relaxed">
              {workspaceInfo.workspaceDir}
            </p>
          ) : null}
        </div>

        {/* Privacy */}
        <div className="mt-3 rounded-lg border border-emerald-400/[0.12] bg-emerald-400/[0.04] p-3">
          <div className="mb-1.5 flex items-center gap-2">
            <ShieldCheck className="size-3.5 text-emerald-400" />
            <p className="font-semibold text-[10px] text-emerald-400/70 uppercase tracking-[0.15em]">
              Privacy
            </p>
          </div>
          <p className="text-[13px] text-emerald-100/50 leading-relaxed">
            {privateSession
              ? "Delete the exe or its support folder and the local context disappears with it."
              : "Keep the support folder beside the exe if you want local context to remain."}
          </p>
        </div>
      </div>
    </aside>
  );
}
