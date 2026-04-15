import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const PATH_SEP_RE = /[/\\]/;

/** Returns the last path segment, handling both / and \ separators. */
export function pathBasename(fullPath: string): string {
  return fullPath.split(PATH_SEP_RE).pop() ?? fullPath;
}

/**
 * Opens a URL in a new browser tab.
 * Only http: and https: schemes are allowed — everything else is silently dropped.
 */
export function openExternalUrl(url: string): void {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  } catch {
    // Invalid URL — do nothing
  }
}
