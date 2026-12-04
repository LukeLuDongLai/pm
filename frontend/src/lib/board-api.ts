import type { BoardData } from "@/lib/kanban";

export type BoardSnapshot = { board: BoardData; revision: number };

export class BoardRequestError extends Error {
  constructor(readonly status: number) {
    super(`Board request failed with HTTP ${status}`);
  }
}

export async function requestBoard(options: RequestInit): Promise<BoardSnapshot> {
  const response = await fetch("/api/board", { cache: "no-store", ...options });
  if (!response.ok) throw new BoardRequestError(response.status);
  return response.json();
}
