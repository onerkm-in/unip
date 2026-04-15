import {
  ArrowLeft,
  Folder,
  Gem,
  HardDrive,
  RefreshCw,
  Shield,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";

import { providerDirectory } from "@/features/chat/provider-directory";
import type { ProviderId } from "@/features/chat/types";
import { loadUserSettings, saveUserSettings } from "./storage";
import type { UserSettings } from "./types";
import { defaultUserSettings } from "./types";

// ─── Section wrapper ──────────────────────────────────────────────────────────

function Section({
  children,
  title,
}: {
  children: React.ReactNode;
  title: string;
}) {
  return (
    <section className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-5">
      <h2 className="mb-4 font-semibold text-[10px] text-zinc-500 uppercase tracking-[0.2em]">
        {title}
      </h2>
      {children}
    </section>
  );
}

// ─── Text input ───────────────────────────────────────────────────────────────

function Field({
  hint,
  label,
  onChange,
  placeholder,
  type = "text",
  value,
}: {
  hint?: string;
  label: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  value: string;
}) {
  return (
    <div>
      <label className="block">
        <span className="mb-1.5 block font-medium text-xs text-zinc-400">
          {label}
        </span>
        <input
          className="w-full rounded-lg border border-white/[0.08] bg-black/20 px-3 py-2.5 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-emerald-400/40 focus:ring-2 focus:ring-emerald-400/10"
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          type={type}
          value={value}
        />
      </label>
      {hint && <p className="mt-1.5 text-[11px] text-zinc-600">{hint}</p>}
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export function SettingsPage() {
  const [settings, setSettings] = useState<UserSettings>(defaultUserSettings);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "saving">(
    "idle"
  );

  useEffect(() => {
    loadUserSettings().then(setSettings).catch(console.error);
  }, []);

  async function handleSave(next: UserSettings) {
    setSettings(next);
    setSaveStatus("saving");
    try {
      await saveUserSettings(next);
      setSaveStatus("saved");
      window.setTimeout(() => setSaveStatus("idle"), 2000);
    } catch {
      setSaveStatus("idle");
    }
  }

  function patch(partial: Partial<UserSettings>) {
    handleSave({ ...settings, ...partial }).catch(console.error);
  }

  function patchProviderAccount(id: ProviderId, value: string) {
    handleSave({
      ...settings,
      providerAccounts: { ...settings.providerAccounts, [id]: value },
    }).catch(console.error);
  }

  return (
    <div className="min-h-screen bg-[#0e0c1e] text-zinc-100">
      <div className="mx-auto flex min-h-screen max-w-4xl flex-col px-4 pt-6 pb-10">
        {/* Header */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-sm text-zinc-400 transition hover:border-white/[0.14] hover:text-zinc-200"
              to="/"
            >
              <ArrowLeft className="size-3.5" />
              Back
            </Link>
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.06]">
                <Gem className="size-4 text-emerald-300" />
              </div>
              <span className="font-semibold text-lg text-white tracking-tight">
                Settings
              </span>
            </div>
          </div>

          <span
            className={`text-[11px] transition-opacity ${saveStatus === "idle" ? "opacity-0" : "opacity-100"} ${saveStatus === "saved" ? "text-emerald-400" : "text-zinc-500"}`}
          >
            {saveStatus === "saving" ? "Saving…" : "Saved"}
          </span>
        </header>

        <main className="mt-6 flex flex-col gap-4">
          {/* ── Profile ─────────────────────────────────────────────── */}
          <Section title="Profile">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                hint="Written into the local resume context file so your AI tools know who you are."
                label="Display name"
                onChange={(v) => patch({ displayName: v })}
                placeholder="Your name"
                value={settings.displayName}
              />
              <Field
                hint="Stored locally on this device only."
                label="Email"
                onChange={(v) => patch({ email: v })}
                placeholder="you@example.com"
                type="email"
                value={settings.email}
              />
            </div>
          </Section>

          {/* ── Session & storage ──────────────────────────────────── */}
          <Section title="Session &amp; storage">
            <div className="rounded-lg border border-emerald-400/[0.12] bg-emerald-400/[0.04] px-4 py-3">
              <p className="font-medium text-emerald-300 text-sm">
                Local — private by default
              </p>
              <p className="mt-1 text-[12px] text-emerald-100/50 leading-relaxed">
                Everything is stored in the{" "}
                <span className="font-mono">unip-support</span> folder beside
                the executable. Nothing leaves your device. Delete that folder
                at any time to wipe all session data completely.
              </p>
            </div>
            <WorkspaceInfoPanel />
          </Section>

          {/* ── Provider accounts ────────────────────────────────────── */}
          <Section title="Provider accounts">
            <p className="mb-4 text-[12px] text-zinc-500 leading-relaxed">
              Record which account you use for each provider. This is a local
              reminder only — the app never connects to any provider on your
              behalf.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {providerDirectory.map((provider) => (
                <Field
                  key={provider.id}
                  label={provider.name}
                  onChange={(v) =>
                    patchProviderAccount(provider.id as ProviderId, v)
                  }
                  placeholder={provider.signInLabel}
                  value={
                    settings.providerAccounts[provider.id as ProviderId] ?? ""
                  }
                />
              ))}
            </div>
          </Section>
        </main>
      </div>
    </div>
  );
}

// ─── Workspace info panel ─────────────────────────────────────────────────────

function WorkspaceInfoPanel() {
  const [info, setInfo] = useState<{
    activityLog: string;
    sessionFile: string;
    workspaceDir: string;
  } | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/workspace");
        if (!res.ok) {
          return;
        }
        const data = (await res.json()) as {
          activityLogFile: string;
          sessionFile: string;
          workspaceDir: string;
        };
        setInfo({
          activityLog: data.activityLogFile,
          sessionFile: data.sessionFile,
          workspaceDir: data.workspaceDir,
        });
      } catch {
        // server not running (plain Vite dev) — panel stays hidden
      }
    }
    load().catch(console.error);
  }, []);

  if (!info) {
    return (
      <p className="mt-3 text-[11px] text-zinc-600">
        Workspace paths are shown when running the desktop app.
      </p>
    );
  }

  return (
    <div className="mt-4 space-y-2">
      <InfoRow
        icon={<HardDrive className="size-3.5" />}
        label="Workspace folder"
        onReveal={() => {
          fetch("/api/reveal", { method: "POST" }).catch(console.error);
        }}
        value={info.workspaceDir}
      />
      <InfoRow
        icon={<RefreshCw className="size-3.5" />}
        label="Session file"
        value={info.sessionFile}
      />
      <InfoRow
        icon={<Shield className="size-3.5" />}
        label="Activity log"
        value={info.activityLog}
      />
    </div>
  );
}

function InfoRow({
  icon,
  label,
  onReveal,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  onReveal?: () => void;
  value: string;
}) {
  return (
    <div className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-3">
      <div className="mb-1 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-semibold text-[10px] text-zinc-600 uppercase tracking-[0.15em]">
          {icon}
          {label}
        </div>
        {onReveal && (
          <button
            className="inline-flex items-center gap-1 text-[11px] text-zinc-500 transition hover:text-emerald-400"
            onClick={onReveal}
            type="button"
          >
            <Folder className="size-3" />
            Reveal
          </button>
        )}
      </div>
      <p className="break-all font-mono text-[11px] text-zinc-500 leading-relaxed">
        {value}
      </p>
    </div>
  );
}

// Necessary for react router lazy load.
export const Component = SettingsPage;
