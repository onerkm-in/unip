import { defaultUserSettings, type UserSettings } from "./types";

const LOCAL_KEY = "unip.settings";

function isValidSettings(value: unknown): value is UserSettings {
  if (!value || typeof value !== "object") {
    return false;
  }
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.displayName === "string" &&
    typeof obj.email === "string" &&
    typeof obj.providerAccounts === "object"
  );
}

async function serverAvailable(): Promise<boolean> {
  try {
    const res = await fetch("/api/workspace", { method: "GET" });
    return res.ok;
  } catch {
    return false;
  }
}

export async function loadUserSettings(): Promise<UserSettings> {
  if (await serverAvailable()) {
    try {
      const res = await fetch("/api/settings");
      const raw: unknown = await res.json();
      return isValidSettings(raw) ? raw : defaultUserSettings;
    } catch {
      return defaultUserSettings;
    }
  }

  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    if (!raw) {
      return defaultUserSettings;
    }
    const parsed: unknown = JSON.parse(raw);
    return isValidSettings(parsed) ? parsed : defaultUserSettings;
  } catch {
    return defaultUserSettings;
  }
}

export async function saveUserSettings(settings: UserSettings): Promise<void> {
  if (await serverAvailable()) {
    await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    return;
  }

  window.localStorage.setItem(LOCAL_KEY, JSON.stringify(settings));
}
