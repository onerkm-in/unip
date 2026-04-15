import { ChatPage } from "@/features/chat/chat-page";

export function HomePage() {
  return <ChatPage />;
}

// Necessary for react router to lazy load.
export const Component = HomePage;
