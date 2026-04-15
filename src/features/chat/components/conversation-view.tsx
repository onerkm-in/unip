import { ArrowRight, Check, Copy, ExternalLink } from "lucide-react";
import { useState } from "react";

import { getProviderProfile } from "@/features/chat/provider-directory";
import type {
  ChatMessage,
  ProviderId,
  RouteMode,
  SupervisorRoute,
} from "@/features/chat/types";
import { openExternalUrl } from "@/lib/utils";

// Per-provider colour tokens
const providerConfig: Record<
  ProviderId,
  { badge: string; dot: string; initials: string }
> = {
  chatgpt: {
    badge: "border-emerald-400/25 bg-emerald-400/[0.08] text-emerald-300",
    dot: "bg-emerald-400",
    initials: "GP",
  },
  claude: {
    badge: "border-amber-400/25 bg-amber-400/[0.08] text-amber-300",
    dot: "bg-amber-400",
    initials: "CL",
  },
  gemini: {
    badge: "border-blue-400/25 bg-blue-400/[0.08] text-blue-300",
    dot: "bg-blue-400",
    initials: "GM",
  },
  perplexity: {
    badge: "border-violet-400/25 bg-violet-400/[0.08] text-violet-300",
    dot: "bg-violet-400",
    initials: "PX",
  },
  deepseek: {
    badge: "border-rose-400/25 bg-rose-400/[0.08] text-rose-300",
    dot: "bg-rose-400",
    initials: "DS",
  },
};

// ─── Open in browser button ───────────────────────────────────────────────────

function OpenButton({ url }: { url: string }) {
  return (
    <button
      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.04] px-2.5 py-1.5 text-[11px] text-zinc-400 transition hover:border-emerald-400/30 hover:text-emerald-300"
      onClick={() => openExternalUrl(url)}
      title="Open in your default browser"
      type="button"
    >
      <ExternalLink className="size-3" />
      Open
    </button>
  );
}

// ─── Copy button ─────────────────────────────────────────────────────────────

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard unavailable
    }
  }

  return (
    <button
      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.04] px-2.5 py-1.5 text-[11px] text-zinc-400 transition hover:border-white/[0.14] hover:text-zinc-200"
      onClick={handleCopy}
      type="button"
    >
      {copied ? (
        <>
          <Check className="size-3" />
          Copied
        </>
      ) : (
        <>
          <Copy className="size-3" />
          Copy
        </>
      )}
    </button>
  );
}

// ─── Single provider handoff card ────────────────────────────────────────────

function SingleHandoffCard({
  handoff,
  route,
}: {
  handoff: ChatMessage | null;
  route: SupervisorRoute;
}) {
  const providerId = handoff?.providerId ?? route.primaryProviderId;
  const config = providerConfig[providerId];
  const provider = getProviderProfile(providerId);
  const copyText = handoff?.copyValue ?? route.handoffPrompt;
  const intentLabel = route.intentLabel;
  const reason = route.reason;
  const fallbacks = route.fallbackProviderIds;

  return (
    <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-5">
      {/* Provider + intent header */}
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-lg border px-2.5 py-1 font-medium text-xs ${config.badge}`}
          >
            {provider.name}
          </span>
          <span className="text-sm text-zinc-300">{intentLabel}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <OpenButton url={provider.url} />
          <CopyButton text={copyText} />
        </div>
      </div>

      {/* Reason */}
      <p className="mb-4 text-[13px] text-zinc-500 leading-relaxed">{reason}</p>

      {/* Handoff block */}
      <div className="whitespace-pre-wrap rounded-lg border border-white/[0.06] bg-black/30 p-3 font-mono text-[11px] text-zinc-400 leading-relaxed">
        {copyText}
      </div>

      {/* Fallbacks */}
      {fallbacks.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] text-zinc-600 uppercase tracking-[0.15em]">
            Fallbacks
          </span>
          {fallbacks.map((fid) => {
            const fp = getProviderProfile(fid);
            const fc = providerConfig[fid];
            return (
              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] ${fc.badge}`}
                key={fid}
              >
                <ArrowRight className="size-2.5" />
                {fp.name}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Parallel grid ───────────────────────────────────────────────────────────

function ParallelCard({ route }: { route: SupervisorRoute }) {
  const config = providerConfig[route.primaryProviderId];
  const provider = getProviderProfile(route.primaryProviderId);

  return (
    <div className="flex flex-col rounded-xl border border-white/[0.08] bg-white/[0.03] p-4">
      {/* Header */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`flex size-7 shrink-0 items-center justify-center rounded-md font-bold text-[9px] ${config.badge}`}
          >
            {config.initials}
          </span>
          <div>
            <p className="font-medium text-sm text-zinc-100">{provider.name}</p>
            <p className="text-[10px] text-zinc-600">{route.intentLabel}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <OpenButton url={provider.url} />
          <CopyButton text={route.handoffPrompt} />
        </div>
      </div>

      {/* Handoff block */}
      <div className="flex-1 whitespace-pre-wrap rounded-lg border border-white/[0.06] bg-black/30 p-3 font-mono text-[10px] text-zinc-500 leading-relaxed">
        {route.handoffPrompt}
      </div>
    </div>
  );
}

// ─── Empty / preview state ───────────────────────────────────────────────────

function EmptyState({
  routeMode,
  routePreview,
  parallelRoutesPreview,
}: {
  routeMode: RouteMode;
  routePreview: SupervisorRoute;
  parallelRoutesPreview: SupervisorRoute[];
}) {
  if (routeMode === "parallel") {
    return (
      <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-6 text-center">
        <div className="mb-3 flex justify-center gap-1.5">
          {(
            [
              "chatgpt",
              "claude",
              "gemini",
              "perplexity",
              "deepseek",
            ] as ProviderId[]
          ).map((id) => (
            <span
              className={`h-2 w-2 rounded-full ${providerConfig[id].dot} opacity-60`}
              key={id}
            />
          ))}
        </div>
        <p className="font-medium text-sm text-zinc-300">Parallel mode ready</p>
        <p className="mt-1 text-[12px] text-zinc-600">
          Your prompt will be formatted for all{" "}
          {parallelRoutesPreview.length || 5} providers at once.
        </p>
      </div>
    );
  }

  const config = providerConfig[routePreview.primaryProviderId];
  const provider = getProviderProfile(routePreview.primaryProviderId);

  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-5">
      <p className="mb-3 font-semibold text-[10px] text-zinc-600 uppercase tracking-[0.2em]">
        Routing preview
      </p>
      <div className="flex items-center gap-2">
        <span
          className={`inline-flex items-center rounded-lg border px-2.5 py-1 font-medium text-xs ${config.badge}`}
        >
          {provider.name}
        </span>
        <span className="text-sm text-zinc-400">
          {routePreview.intentLabel}
        </span>
      </div>
      <p className="mt-2.5 text-[12px] text-zinc-600 leading-relaxed">
        {routePreview.reason}
      </p>
    </div>
  );
}

// ─── Main export ─────────────────────────────────────────────────────────────

export function ConversationView({
  latestHandoffs,
  parallelRoutesPreview,
  routeMode,
  routePreview,
}: {
  latestHandoffs: ChatMessage[];
  parallelRoutesPreview: SupervisorRoute[];
  routeMode: RouteMode;
  routePreview: SupervisorRoute;
}) {
  // No handoffs yet — show preview
  if (latestHandoffs.length === 0) {
    return (
      <EmptyState
        parallelRoutesPreview={parallelRoutesPreview}
        routeMode={routeMode}
        routePreview={routePreview}
      />
    );
  }

  // Multiple handoffs = parallel run
  if (latestHandoffs.length > 1) {
    // Build routes for each handoff card (use routePreview shape, override provider id)
    const parallelCards = latestHandoffs.map((msg) => {
      const pid = msg.providerId ?? "chatgpt";
      const provider = getProviderProfile(pid);
      const route: SupervisorRoute = {
        primaryProviderId: pid,
        intentLabel: provider.strengths[0] ?? "General",
        reason: provider.summary,
        fallbackProviderIds: [],
        responseStyle: "Answer directly.",
        handoffPrompt: msg.copyValue ?? msg.body,
      };
      return route;
    });

    return (
      <div className="flex flex-col gap-3">
        <p className="font-semibold text-[10px] text-zinc-600 uppercase tracking-[0.2em]">
          Parallel handoffs — {parallelCards.length} providers
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {parallelCards.map((route) => (
            <ParallelCard key={route.primaryProviderId} route={route} />
          ))}
        </div>
      </div>
    );
  }

  // Single handoff = auto or manual
  const singleHandoff = latestHandoffs[0];
  return (
    <SingleHandoffCard handoff={singleHandoff ?? null} route={routePreview} />
  );
}
