import type { BoardSnapshot } from "@/lib/board-api";

export type ChatTurn = { role: "user" | "assistant"; content: string };
type ChatReply = { reply: string } | ({ reply: string } & BoardSnapshot);

export class ChatRequestError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export async function requestChat(message: string, history: ChatTurn[], signal: AbortSignal): Promise<ChatReply> {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, history }),
    signal,
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ChatRequestError(
      response.status,
      typeof body?.detail === "string" ? body.detail : "Could not get a reply. Try again."
    );
  }
  return response.json();
}
