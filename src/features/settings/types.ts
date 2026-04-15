import type { ProviderId } from "@/features/chat/types";

export interface UserSettings {
  displayName: string;
  email: string;
  /** Reminder notes: which account the user logs into each provider with. */
  providerAccounts: Partial<Record<ProviderId, string>>;
}

export const defaultUserSettings: UserSettings = {
  displayName: "",
  email: "",
  providerAccounts: {},
};
