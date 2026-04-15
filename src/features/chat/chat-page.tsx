import { Gem, Plus, Settings2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";

import { ChatComposer } from "@/features/chat/components/chat-composer";
import { ConversationView } from "@/features/chat/components/conversation-view";
import { getProviderProfile } from "@/features/chat/provider-directory";
import {
  loadWorkspaceState,
  saveWorkspaceState,
} from "@/features/chat/storage";
import { routeAllProviders, routePrompt } from "@/features/chat/supervisor";
import type {
  ChatMessage,
  ProviderId,
  RouteMode,
  WorkspaceInfo,
  WorkspaceSnapshot,
} from "@/features/chat/types";

function createMessage(message: Omit<ChatMessage, "id">): ChatMessage {
  return {
    ...message,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  };
}

const introMessage = createMessage({
  role: "supervisor",
  title: "Ready",
  body: "Type a prompt. Auto picks the best provider, Parallel sends to all five at once, or choose one yourself.",
});

function createDefaultWorkspaceSnapshot(): WorkspaceSnapshot {
  return {
    draftPrompt: "",
    lastPrompt:
      "Plan an offline desktop app that can route questions to the best LLM.",
    messages: [introMessage],
    privateSession: true,
    routeMode: "auto",
    selectedProviderId: "chatgpt",
  };
}

export function ChatPage() {
  const defaultSnapshot = useMemo(() => createDefaultWorkspaceSnapshot(), []);
  const [routeMode, setRouteMode] = useState<RouteMode>(
    defaultSnapshot.routeMode
  );
  const [selectedProviderId, setSelectedProviderId] = useState<ProviderId>(
    defaultSnapshot.selectedProviderId
  );
  const [privateSession, setPrivateSession] = useState(
    defaultSnapshot.privateSession
  );
  const [draftPrompt, setDraftPrompt] = useState(defaultSnapshot.draftPrompt);
  const [lastPrompt, setLastPrompt] = useState(defaultSnapshot.lastPrompt);
  const [messages, setMessages] = useState<ChatMessage[]>(
    defaultSnapshot.messages
  );
  const [storageStatus, setStorageStatus] = useState<
    "error" | "loading" | "ready"
  >("loading");
  const [, setWorkspaceInfo] = useState<WorkspaceInfo | null>(null);
  const [, setStorageError] = useState<string | null>(null);

  // Single-provider preview (used for auto/manual display)
  const routePreview = useMemo(
    () =>
      routePrompt({
        prompt: draftPrompt.trim() || lastPrompt,
        // "parallel" uses the same keyword logic as "auto" for the preview
        routeMode: routeMode === "parallel" ? "auto" : routeMode,
        selectedProviderId,
        privateSession,
      }),
    [draftPrompt, lastPrompt, privateSession, routeMode, selectedProviderId]
  );

  // All-provider preview (used for parallel display)
  const parallelRoutesPreview = useMemo(
    () =>
      routeMode === "parallel"
        ? routeAllProviders({
            prompt: draftPrompt.trim() || lastPrompt,
            privateSession,
          })
        : [],
    [draftPrompt, lastPrompt, privateSession, routeMode]
  );

  const queryCount = messages.filter((m) => m.role === "user").length;

  // Derive latest handoff batch (messages after the last user message)
  const latestHandoffs = useMemo(() => {
    const lastUserIdx = messages
      .map((m, i) => (m.role === "user" ? i : -1))
      .filter((i) => i >= 0)
      .pop();
    if (lastUserIdx === undefined) {
      return [];
    }
    return messages.slice(lastUserIdx + 1).filter((m) => m.role === "handoff");
  }, [messages]);

  // Hydrate from storage on mount
  useEffect(() => {
    let ignore = false;

    async function hydrateWorkspace() {
      try {
        const workspaceState = await loadWorkspaceState(defaultSnapshot);
        if (ignore) {
          return;
        }
        setDraftPrompt(workspaceState.snapshot.draftPrompt);
        setLastPrompt(workspaceState.snapshot.lastPrompt);
        setMessages(workspaceState.snapshot.messages);
        setPrivateSession(workspaceState.snapshot.privateSession);
        setRouteMode(workspaceState.snapshot.routeMode);
        setSelectedProviderId(workspaceState.snapshot.selectedProviderId);
        setWorkspaceInfo(workspaceState.info);
        setStorageError(null);
        setStorageStatus("ready");
      } catch (error) {
        if (ignore) {
          return;
        }
        setDraftPrompt(defaultSnapshot.draftPrompt);
        setLastPrompt(defaultSnapshot.lastPrompt);
        setMessages(defaultSnapshot.messages);
        setPrivateSession(defaultSnapshot.privateSession);
        setRouteMode(defaultSnapshot.routeMode);
        setSelectedProviderId(defaultSnapshot.selectedProviderId);
        setWorkspaceInfo(null);
        setStorageError(
          error instanceof Error ? error.message : "Storage error"
        );
        setStorageStatus("error");
      }
    }

    hydrateWorkspace().catch((error) => {
      if (!ignore) {
        setStorageError(
          error instanceof Error ? error.message : "Storage error"
        );
        setStorageStatus("error");
      }
    });

    return () => {
      ignore = true;
    };
  }, [defaultSnapshot]);

  // Persist on state change (debounced 200 ms)
  useEffect(() => {
    if (storageStatus !== "ready") {
      return;
    }

    const snapshot: WorkspaceSnapshot = {
      draftPrompt,
      lastPrompt,
      messages,
      privateSession,
      routeMode,
      selectedProviderId,
    };

    const timeoutId = window.setTimeout(() => {
      saveWorkspaceState(snapshot)
        .then((info) => {
          setWorkspaceInfo(info);
          setStorageError(null);
        })
        .catch((error) => {
          setStorageError(
            error instanceof Error ? error.message : "Save error"
          );
          setStorageStatus("error");
        });
    }, 200);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [
    draftPrompt,
    lastPrompt,
    messages,
    privateSession,
    routeMode,
    selectedProviderId,
    storageStatus,
  ]);

  function resetConversation() {
    setDraftPrompt(defaultSnapshot.draftPrompt);
    setLastPrompt(defaultSnapshot.lastPrompt);
    setMessages(defaultSnapshot.messages);
    setPrivateSession(defaultSnapshot.privateSession);
    setRouteMode(defaultSnapshot.routeMode);
    setSelectedProviderId(defaultSnapshot.selectedProviderId);
  }

  function handleSubmit() {
    const nextPrompt = draftPrompt.trim();
    if (!nextPrompt) {
      return;
    }

    const userMsg = createMessage({
      role: "user",
      title: "Prompt",
      body: nextPrompt,
      copyValue: nextPrompt,
    });

    if (routeMode === "parallel") {
      const routes = routeAllProviders({ prompt: nextPrompt, privateSession });
      const handoffMsgs = routes.map((route) =>
        createMessage({
          role: "handoff",
          title: getProviderProfile(route.primaryProviderId).name,
          body: route.handoffPrompt,
          copyValue: route.handoffPrompt,
          providerId: route.primaryProviderId,
        })
      );
      setMessages((current) => [...current, userMsg, ...handoffMsgs]);
    } else {
      const nextRoute = routePrompt({
        prompt: nextPrompt,
        routeMode,
        selectedProviderId,
        privateSession,
      });
      const provider = getProviderProfile(nextRoute.primaryProviderId);
      const fallbackText =
        nextRoute.fallbackProviderIds.length > 0
          ? nextRoute.fallbackProviderIds
              .map((id) => getProviderProfile(id).name)
              .join(", ")
          : "None";

      const supervisorMsg = createMessage({
        role: "supervisor",
        title: `Routed to ${provider.name}`,
        body: [
          `Intent: ${nextRoute.intentLabel}`,
          `Reason: ${nextRoute.reason}`,
          `Fallbacks: ${fallbackText}`,
        ].join("\n"),
      });
      const handoffMsg = createMessage({
        role: "handoff",
        title: "Copy-ready handoff",
        body: nextRoute.handoffPrompt,
        copyValue: nextRoute.handoffPrompt,
        providerId: nextRoute.primaryProviderId,
      });
      setMessages((current) => [
        ...current,
        userMsg,
        supervisorMsg,
        handoffMsg,
      ]);
    }

    setLastPrompt(nextPrompt);
    setDraftPrompt("");
  }

  return (
    <div className="min-h-screen bg-[#0e0c1e] text-zinc-100">
      <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-4 pt-6 pb-10">
        {/* Header */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.06]">
              <Gem className="size-4 text-emerald-300" />
            </div>
            <span className="font-semibold text-lg text-white tracking-tight">
              Unip
            </span>
          </div>

          <div className="flex items-center gap-2">
            {queryCount > 0 && (
              <span className="rounded-md border border-white/[0.06] bg-white/[0.04] px-2.5 py-1 text-[11px] text-zinc-500">
                {queryCount} {queryCount === 1 ? "prompt" : "prompts"}
              </span>
            )}
            <button
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-sm text-zinc-400 transition hover:border-white/[0.14] hover:text-zinc-200"
              onClick={resetConversation}
              type="button"
            >
              <Plus className="size-3.5" />
              New
            </button>
            <Link
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-sm text-zinc-400 transition hover:border-white/[0.14] hover:text-zinc-200"
              to="/settings"
            >
              <Settings2 className="size-3.5" />
              Settings
            </Link>
          </div>
        </header>

        {/* Main */}
        <main className="mt-6 flex flex-1 flex-col gap-4">
          <ChatComposer
            draftPrompt={draftPrompt}
            onDraftPromptChange={setDraftPrompt}
            onPrivateSessionToggle={() => setPrivateSession((v) => !v)}
            onProviderSelect={setSelectedProviderId}
            onRouteModeChange={setRouteMode}
            onStarterPromptClick={setDraftPrompt}
            onSubmit={handleSubmit}
            privateSession={privateSession}
            routeMode={routeMode}
            selectedProviderId={selectedProviderId}
          />
          <ConversationView
            latestHandoffs={latestHandoffs}
            parallelRoutesPreview={parallelRoutesPreview}
            routeMode={routeMode}
            routePreview={routePreview}
          />
        </main>
      </div>
    </div>
  );
}
