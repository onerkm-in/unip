import { Sparkles, Zap } from "lucide-react";

import { providerDirectory } from "@/features/chat/provider-directory";
import type {
  ProviderId,
  RouteMode,
  WorkspaceInfo,
} from "@/features/chat/types";
import { pathBasename } from "@/lib/utils";

interface ProviderAvatar {
  bg: string;
  initials: string;
}

const providerAvatars: Record<ProviderId, ProviderAvatar> = {
  chatgpt: { bg: "bg-emerald-500", initials: "GP" },
  claude: { bg: "bg-amber-500", initials: "CL" },
  gemini: { bg: "bg-blue-500", initials: "GM" },
  perplexity: { bg: "bg-violet-500", initials: "PX" },
  deepseek: { bg: "bg-rose-500", initials: "DS" },
};

export function ProviderSidebar({
  onRouteModeChange,
  onProviderSelect,
  privateSession,
  routeMode,
  selectedProviderId,
  storageError,
  storageStatus,
  workspaceInfo,
}: {
  onRouteModeChange: (value: RouteMode) => void;
  onProviderSelect: (providerId: ProviderId) => void;
  privateSession: boolean;
  routeMode: RouteMode;
  selectedProviderId: ProviderId;
  storageError: string | null;
  storageStatus: "error" | "loading" | "ready";
  workspaceInfo: WorkspaceInfo | null;
}) {
  const workspaceName = workspaceInfo
    ? pathBasename(workspaceInfo.workspaceDir)
    : undefined;

  return (
    <aside className="flex flex-col gap-3">
      {/* Provider selection card */}
      <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 text-zinc-100">
        {/* Section label */}
        <div className="mb-4 flex items-center gap-2">
          <span className="h-3.5 w-0.5 shrink-0 rounded-full bg-emerald-400" />
          <p className="font-semibold text-[10px] text-zinc-400 uppercase tracking-[0.2em]">
            Provider Selection
          </p>
        </div>

        {/* Route mode tabs */}
        <div className="mb-4 grid grid-cols-2 gap-1 rounded-lg border border-white/[0.06] bg-black/30 p-1">
          <button
            className={`flex items-center justify-center gap-1.5 rounded-md py-2 font-medium text-xs transition-all ${
              routeMode === "auto"
                ? "bg-white/[0.1] text-white"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
            onClick={() => onRouteModeChange("auto")}
            type="button"
          >
            <Sparkles className="size-3" />
            Auto Route
          </button>
          <button
            className={`flex items-center justify-center gap-1.5 rounded-md py-2 font-medium text-xs transition-all ${
              routeMode === "manual"
                ? "bg-white/[0.1] text-white"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
            onClick={() => onRouteModeChange("manual")}
            type="button"
          >
            <Zap className="size-3" />
            Manual
          </button>
        </div>

        {/* Provider list */}
        <div className="space-y-1">
          {providerDirectory.map((provider) => {
            const isSelected = selectedProviderId === provider.id;
            const avatar = providerAvatars[provider.id];

            return (
              <button
                className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-all ${
                  isSelected
                    ? "border-white/[0.12] bg-white/[0.07]"
                    : "border-transparent hover:border-white/[0.05] hover:bg-white/[0.03]"
                }`}
                key={provider.id}
                onClick={() => onProviderSelect(provider.id)}
                type="button"
              >
                {/* Brand avatar */}
                <span
                  className={`flex size-8 shrink-0 items-center justify-center rounded-lg font-bold text-[10px] text-white ${avatar.bg}`}
                >
                  {avatar.initials}
                </span>

                {/* Name + status */}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-sm text-zinc-100">
                    {provider.name}
                  </p>
                  <p className="truncate text-[11px] text-zinc-500">
                    {provider.statusLabel}
                  </p>
                </div>

                {/* Toggle pill */}
                <span
                  className={`relative flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                    isSelected ? "bg-emerald-500/30" : "bg-white/[0.08]"
                  }`}
                >
                  <span
                    className={`absolute size-3.5 rounded-full bg-white shadow-sm transition-all duration-200 ${
                      isSelected ? "left-[18px]" : "left-0.5"
                    }`}
                  />
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Workspace status card */}
      <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4">
        <p className="mb-2.5 font-semibold text-[10px] text-zinc-500 uppercase tracking-[0.2em]">
          Local Workspace
        </p>

        {storageStatus === "error" && (
          <p className="text-rose-400 text-xs leading-relaxed">
            {storageError}
          </p>
        )}
        {storageStatus === "loading" && (
          <p className="text-xs text-zinc-400">Preparing workspace…</p>
        )}
        {storageStatus === "ready" && (
          <>
            <p className="font-medium text-xs text-zinc-200">
              {workspaceName ?? "Support folder active"}
            </p>
            <p className="mt-1.5 text-[11px] text-zinc-600 leading-relaxed">
              {privateSession
                ? "Session-scoped — context clears with the executable."
                : "Keep the support folder beside the exe to retain context."}
            </p>
          </>
        )}
      </div>
    </aside>
  );
}
