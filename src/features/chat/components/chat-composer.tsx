import { Lock, Sparkles, Zap } from "lucide-react";

import { providerDirectory } from "@/features/chat/provider-directory";
import type { ProviderId, RouteMode } from "@/features/chat/types";

const starterPrompts = [
  "Review this TypeScript bug and suggest a patch.",
  "Find the latest OpenAI API changes and cite sources.",
  "Draft a product spec for a local multi-LLM desktop app.",
  "Explain transformer attention with a worked example.",
];

const providerAccent: Record<ProviderId, string> = {
  chatgpt:
    "border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20",
  claude:
    "border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20",
  gemini:
    "border-blue-500/40 bg-blue-500/10 text-blue-300 hover:bg-blue-500/20",
  perplexity:
    "border-violet-500/40 bg-violet-500/10 text-violet-300 hover:bg-violet-500/20",
  deepseek:
    "border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20",
};

export function ChatComposer({
  draftPrompt,
  onDraftPromptChange,
  onPrivateSessionToggle,
  onProviderSelect,
  onRouteModeChange,
  onStarterPromptClick,
  onSubmit,
  privateSession,
  routeMode,
  selectedProviderId,
}: {
  draftPrompt: string;
  onDraftPromptChange: (value: string) => void;
  onPrivateSessionToggle: () => void;
  onProviderSelect: (id: ProviderId) => void;
  onRouteModeChange: (value: RouteMode) => void;
  onStarterPromptClick: (value: string) => void;
  onSubmit: () => void;
  privateSession: boolean;
  routeMode: RouteMode;
  selectedProviderId: ProviderId;
}) {
  return (
    <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4">
      {/* Mode selector */}
      <div className="mb-4 grid grid-cols-3 gap-1 rounded-lg border border-white/[0.06] bg-black/20 p-1">
        <ModeTab
          active={routeMode === "auto"}
          icon={<Sparkles className="size-3" />}
          label="Auto Route"
          onClick={() => onRouteModeChange("auto")}
        />
        <ModeTab
          active={routeMode === "parallel"}
          highlight
          icon={
            <span className="grid size-3 grid-cols-2 gap-[2px]">
              <span className="rounded-[1px] bg-current opacity-80" />
              <span className="rounded-[1px] bg-current opacity-80" />
              <span className="rounded-[1px] bg-current opacity-80" />
              <span className="rounded-[1px] bg-current opacity-80" />
            </span>
          }
          label="Parallel"
          onClick={() => onRouteModeChange("parallel")}
        />
        <ModeTab
          active={routeMode === "manual"}
          icon={<Zap className="size-3" />}
          label="Manual"
          onClick={() => onRouteModeChange("manual")}
        />
      </div>

      {/* Mode description */}
      <p className="mb-3 text-[11px] text-zinc-600">
        {routeMode === "auto" &&
          "Supervisor analyses your prompt and picks the best provider automatically."}
        {routeMode === "parallel" &&
          "Your prompt goes to all five providers at once — compare and pick the best response."}
        {routeMode === "manual" &&
          "Choose a provider below, then route directly to it."}
      </p>

      {/* Provider picker (manual only) */}
      {routeMode === "manual" && (
        <div className="mb-4 flex flex-wrap gap-1.5">
          {providerDirectory.map((provider) => {
            const isSelected = selectedProviderId === provider.id;
            const accent = providerAccent[provider.id];
            return (
              <button
                className={`rounded-lg border px-3 py-1.5 font-medium text-xs transition ${
                  isSelected
                    ? accent
                    : "border-white/[0.07] bg-white/[0.03] text-zinc-500 hover:border-white/[0.12] hover:text-zinc-300"
                }`}
                key={provider.id}
                onClick={() => onProviderSelect(provider.id)}
                type="button"
              >
                {provider.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Starter prompt chips */}
      <div className="mb-3 flex flex-wrap gap-1.5">
        {starterPrompts.map((prompt) => (
          <button
            className="rounded-lg border border-white/[0.06] bg-white/[0.03] px-2.5 py-1.5 text-left text-[11px] text-zinc-500 transition hover:border-white/[0.1] hover:text-zinc-300"
            key={prompt}
            onClick={() => onStarterPromptClick(prompt)}
            type="button"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Textarea */}
      <textarea
        className="min-h-[100px] w-full resize-none rounded-lg border border-white/[0.08] bg-black/20 px-4 py-3 text-sm text-zinc-100 leading-relaxed outline-none transition placeholder:text-zinc-600 focus:border-emerald-400/40 focus:ring-2 focus:ring-emerald-400/10"
        onChange={(e) => onDraftPromptChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            onSubmit();
          }
        }}
        placeholder="Type your prompt here. Ctrl+Enter to submit."
        value={draftPrompt}
      />

      {/* Actions row */}
      <div className="mt-3 flex items-center justify-between gap-3">
        <button
          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 font-medium text-xs transition ${
            privateSession
              ? "border-emerald-400/30 bg-emerald-400/[0.08] text-emerald-300"
              : "border-white/[0.08] text-zinc-500 hover:border-white/[0.12] hover:text-zinc-300"
          }`}
          onClick={onPrivateSessionToggle}
          type="button"
        >
          {privateSession ? (
            <Lock className="size-3.5" />
          ) : (
            <Sparkles className="size-3.5" />
          )}
          {privateSession ? "Private on" : "Private off"}
        </button>

        <button
          className="rounded-lg bg-emerald-400 px-4 py-2 font-semibold text-sm text-zinc-950 transition hover:bg-emerald-300 disabled:opacity-40"
          disabled={!draftPrompt.trim()}
          onClick={onSubmit}
          type="button"
        >
          {routeMode === "parallel" ? "Route to all →" : "Route →"}
        </button>
      </div>
    </div>
  );
}

function modeTabClass(active: boolean, highlight: boolean | undefined): string {
  if (!active) {
    return "text-zinc-500 hover:text-zinc-300";
  }
  if (highlight) {
    return "bg-emerald-500/20 text-emerald-300";
  }
  return "bg-white/[0.1] text-white";
}

function ModeTab({
  active,
  highlight,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  highlight?: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      className={`flex items-center justify-center gap-1.5 rounded-md py-2 font-medium text-xs transition-all ${modeTabClass(active, highlight)}`}
      onClick={onClick}
      type="button"
    >
      {icon}
      {label}
    </button>
  );
}
