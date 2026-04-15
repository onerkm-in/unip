import type { ProviderProfile } from "./types";

export const providerDirectory: ProviderProfile[] = [
  {
    id: "chatgpt",
    name: "ChatGPT",
    signInLabel: "OpenAI or Microsoft account",
    statusLabel: "Great for coding and general work",
    summary:
      "Balanced default for product work, coding help, and structured answers.",
    strengths: ["Code fixes", "Agent workflows", "Structured output"],
    url: "https://chat.openai.com",
  },
  {
    id: "claude",
    name: "Claude",
    signInLabel: "Native account",
    statusLabel: "Strong for long-form reasoning",
    summary:
      "Comfortable with careful drafting, specs, and nuanced writing tasks.",
    strengths: ["Long context", "Writing", "Deep reviews"],
    url: "https://claude.ai",
  },
  {
    id: "gemini",
    name: "Gemini",
    signInLabel: "Google account",
    statusLabel: "Useful for Google-linked workflows",
    summary:
      "A good fit when the task leans toward search, workspace, or multimodal flow.",
    strengths: ["Google login", "Search-adjacent work", "Multimodal tasks"],
    url: "https://gemini.google.com",
  },
  {
    id: "perplexity",
    name: "Perplexity",
    signInLabel: "Google, Apple, or email",
    statusLabel: "Best for current web research",
    summary:
      "Handy when the answer depends on fresh sources and cited browsing.",
    strengths: ["Fresh results", "Citations", "Comparisons"],
    url: "https://www.perplexity.ai",
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    signInLabel: "Native account",
    statusLabel: "Strong for math-heavy reasoning",
    summary:
      "Useful for algorithmic thinking, technical breakdowns, and benchmark-style prompts.",
    strengths: ["Math", "Algorithms", "Technical reasoning"],
    url: "https://chat.deepseek.com",
  },
];

export function getProviderProfile(providerId: ProviderProfile["id"]) {
  const provider = providerDirectory.find(
    (currentProvider) => currentProvider.id === providerId
  );

  if (!provider) {
    throw new Error(`Unknown provider: ${providerId}`);
  }

  return provider;
}
