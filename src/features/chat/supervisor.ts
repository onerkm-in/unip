import { getProviderProfile, providerDirectory } from "./provider-directory";
import type { ProviderId, RouteMode, SupervisorRoute } from "./types";

const researchKeywords = [
  "latest",
  "today",
  "recent",
  "news",
  "price",
  "pricing",
  "compare",
  "sources",
  "citation",
  "citations",
  "research",
  "paper",
  "browse",
];

const codingKeywords = [
  "code",
  "bug",
  "debug",
  "fix",
  "refactor",
  "typescript",
  "javascript",
  "react",
  "tauri",
  "api",
  "function",
  "stack trace",
];

const writingKeywords = [
  "draft",
  "write",
  "proposal",
  "spec",
  "plan",
  "strategy",
  "memo",
  "summarize",
  "summary",
  "document",
];

const multimodalKeywords = [
  "image",
  "video",
  "photo",
  "diagram",
  "slides",
  "presentation",
  "youtube",
  "drive",
  "gmail",
  "google",
];

const reasoningKeywords = [
  "math",
  "proof",
  "equation",
  "algorithm",
  "complexity",
  "benchmark",
  "reasoning",
  "derive",
];

function matchesKeyword(prompt: string, keyword: string): boolean {
  // Multi-word phrases are specific enough without boundary guards.
  if (keyword.includes(" ")) {
    return prompt.includes(keyword);
  }
  // Single-word: require a word boundary so "fix" doesn't match "prefix".
  return new RegExp(`\\b${keyword}\\b`).test(prompt);
}

function includesAny(prompt: string, keywords: string[]) {
  return keywords.some((keyword) => matchesKeyword(prompt, keyword));
}

function buildRoute(
  providerId: ProviderId,
  intentLabel: string,
  reason: string,
  responseStyle: string,
  fallbackProviderIds: ProviderId[],
  prompt: string,
  privateSession: boolean
): SupervisorRoute {
  const provider = getProviderProfile(providerId);
  const sessionLine = privateSession
    ? "Keep the answer session-scoped. Do not assume stored memory."
    : "Carry forward relevant context from earlier turns in this open session.";

  const handoffPrompt = [
    `Provider: ${provider.name}`,
    `Intent: ${intentLabel}`,
    `Response style: ${responseStyle}`,
    sessionLine,
    "",
    "User request:",
    prompt.trim(),
  ].join("\n");

  return {
    primaryProviderId: providerId,
    intentLabel,
    reason,
    fallbackProviderIds,
    responseStyle,
    handoffPrompt,
  };
}

export function routePrompt({
  prompt,
  routeMode,
  selectedProviderId,
  privateSession,
}: {
  prompt: string;
  routeMode: RouteMode;
  selectedProviderId: ProviderId;
  privateSession: boolean;
}): SupervisorRoute {
  const normalizedPrompt = prompt.trim().toLowerCase();

  if (routeMode === "manual") {
    return buildRoute(
      selectedProviderId,
      "Manual handoff",
      "The route is locked to the provider you selected.",
      "Answer directly, stay concise, and keep the output easy to copy.",
      [],
      prompt,
      privateSession
    );
  }

  if (includesAny(normalizedPrompt, researchKeywords)) {
    return buildRoute(
      "perplexity",
      "Fresh web research",
      "This looks time-sensitive or source-sensitive, so live research is the best first hop.",
      "Use recent sources, show links or citations, and keep the answer scan-friendly.",
      ["gemini", "chatgpt"],
      prompt,
      privateSession
    );
  }

  if (includesAny(normalizedPrompt, codingKeywords)) {
    return buildRoute(
      "chatgpt",
      "Coding and implementation",
      "The prompt reads like engineering work, where code generation and tool-style reasoning matter most.",
      "Return concrete steps, code where useful, and call out tradeoffs briefly.",
      ["claude", "deepseek"],
      prompt,
      privateSession
    );
  }

  if (includesAny(normalizedPrompt, writingKeywords)) {
    return buildRoute(
      "claude",
      "Long-form drafting",
      "The request leans toward writing quality, synthesis, or a careful narrative arc.",
      "Write clearly, preserve nuance, and organize the answer into clean sections.",
      ["chatgpt", "gemini"],
      prompt,
      privateSession
    );
  }

  if (includesAny(normalizedPrompt, multimodalKeywords)) {
    return buildRoute(
      "gemini",
      "Google-linked and multimodal work",
      "The task hints at multimodal context or a Google-centered workflow.",
      "Blend concise explanation with useful structure and next actions.",
      ["chatgpt", "perplexity"],
      prompt,
      privateSession
    );
  }

  if (includesAny(normalizedPrompt, reasoningKeywords)) {
    return buildRoute(
      "deepseek",
      "Math-heavy reasoning",
      "The prompt suggests technical derivation or algorithmic reasoning where stepwise depth matters.",
      "Show the reasoning clearly, keep notation tidy, and include a short summary at the end.",
      ["chatgpt", "claude"],
      prompt,
      privateSession
    );
  }

  return buildRoute(
    "chatgpt",
    "Balanced general route",
    "This looks broad enough that a strong general model is the best opening move.",
    "Give a direct answer first, then add detail only where it earns its keep.",
    ["claude", "gemini"],
    prompt,
    privateSession
  );
}

export function routeAllProviders({
  prompt,
  privateSession,
}: {
  prompt: string;
  privateSession: boolean;
}): SupervisorRoute[] {
  const sessionLine = privateSession
    ? "Keep the answer session-scoped. Do not assume stored memory."
    : "Carry forward relevant context from earlier turns in this open session.";

  return providerDirectory.map((provider) => {
    const handoffPrompt = [
      `Prompt for: ${provider.name}`,
      `Strengths: ${provider.strengths.join(", ")}`,
      sessionLine,
      "",
      "User request:",
      prompt.trim(),
    ].join("\n");

    return {
      primaryProviderId: provider.id,
      intentLabel: provider.strengths[0] ?? "General",
      reason: provider.summary,
      fallbackProviderIds: [],
      responseStyle: "Answer directly and concisely.",
      handoffPrompt,
    };
  });
}
