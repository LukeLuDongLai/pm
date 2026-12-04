import { useEffect, useRef, useState, type FormEvent } from "react";
import clsx from "clsx";
import { BoardRequestError, requestBoard, type BoardSnapshot } from "@/lib/board-api";
import { ChatRequestError, requestChat, type ChatTurn } from "@/lib/chat-api";

type ChatSidebarProps = {
  id: string;
  open: boolean;
  onClose: () => void;
  onSnapshot: (snapshot: BoardSnapshot) => void;
  onSessionExpired: () => void;
};

export function ChatSidebar({ id, open, onClose, onSnapshot, onSessionExpired }: ChatSidebarProps) {
  const [history, setHistory] = useState<ChatTurn[]>([]);
  const [draft, setDraft] = useState("");
  const [pendingMessage, setPendingMessage] = useState("");
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const transcript = useRef<HTMLDivElement>(null);

  useEffect(() => () => request.current?.abort(), []);

  useEffect(() => {
    if (open) composer.current?.focus();
  }, [open]);

  useEffect(() => {
    const log = transcript.current;
    if (log && open) log.scrollTop = log.scrollHeight;
  }, [open, history.length, pendingMessage]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = draft.trim();
    if (!message || request.current) return;

    const controller = new AbortController();
    const { signal } = controller;
    request.current = controller;
    setPendingMessage(message);
    setDraft("");
    setError("");

    try {
      const reply = await requestChat(message, history, signal);
      if (signal.aborted) return;
      if ("board" in reply) onSnapshot({ board: reply.board, revision: reply.revision });
      setHistory([...history, { role: "user", content: message }, { role: "assistant", content: reply.reply }]);
    } catch (cause) {
      if (signal.aborted) return;
      if (cause instanceof ChatRequestError && cause.status === 401) {
        onSessionExpired();
        return;
      }

      setDraft(draft);
      if (cause instanceof ChatRequestError && cause.status === 409) {
        try {
          const latest = await requestBoard({ signal });
          if (signal.aborted) return;
          onSnapshot(latest);
          setError("The board changed during your request. Review the latest board and try again.");
        } catch (refreshError) {
          if (signal.aborted) return;
          if (refreshError instanceof BoardRequestError && refreshError.status === 401) onSessionExpired();
          else setError("The board changed and could not be refreshed. Try again.");
        }
      } else {
        setError(cause instanceof ChatRequestError ? cause.message : "Could not get a reply. Try again.");
      }
    } finally {
      request.current = null;
      if (!signal.aborted) setPendingMessage("");
    }
  }

  const messages: ChatTurn[] = pendingMessage ? [...history, { role: "user", content: pendingMessage }] : history;

  return (
    <aside
      id={id}
      aria-labelledby={`${id}-title`}
      hidden={!open}
      className="order-first min-w-0 overflow-hidden rounded-3xl border border-[var(--stroke)] bg-white shadow-[var(--shadow)] xl:order-last"
    >
      <div className="flex items-center justify-between gap-3 border-b border-[var(--stroke)] px-5 py-4">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="h-1 w-6 rounded-full bg-[var(--accent-yellow)]" />
          <h2 id={`${id}-title`} className="font-display text-xl font-semibold">AI chat</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full px-3 py-1.5 text-sm font-semibold text-[var(--navy-dark)] hover:bg-[var(--surface)]"
        >
          Close chat
        </button>
      </div>

      <div
        ref={transcript}
        role="log"
        aria-label="Conversation"
        tabIndex={0}
        className="max-h-64 min-h-28 space-y-3 overflow-y-auto overscroll-contain bg-[var(--surface)] p-4 xl:max-h-[28rem] xl:min-h-44"
      >
        {messages.length === 0 && (
          <p className="text-sm leading-6">Ask about the board or request a card change.</p>
        )}
        {messages.map(({ role, content }, index) => (
          <div
            key={index}
            className={clsx(
              "w-fit max-w-[92%] rounded-2xl border border-[var(--stroke)] px-3 py-2 text-sm leading-6",
              role === "user" ? "ml-auto bg-[var(--navy-dark)] text-white" : "bg-white"
            )}
          >
            <p className="text-xs font-semibold">{role === "user" ? "You" : "AI"}</p>
            <p className="whitespace-pre-wrap wrap-anywhere">{content}</p>
          </div>
        ))}
        {pendingMessage && <p role="status" className="text-sm">Waiting for a reply…</p>}
      </div>

      <form onSubmit={sendMessage} className="space-y-3 border-t border-[var(--stroke)] px-4 py-4">
        {error && <p role="alert" className="text-sm font-medium leading-5 text-[var(--secondary-purple)]">{error}</p>}
        <label className="block space-y-1.5 text-sm font-semibold">
          <span>Message</span>
          <textarea
            ref={composer}
            value={draft}
            onChange={(event) => setDraft(event.currentTarget.value)}
            rows={3}
            readOnly={Boolean(pendingMessage)}
            className="block w-full resize-y rounded-xl border border-[var(--stroke)] bg-[var(--surface)] px-3 py-2 font-normal focus-visible:outline-2 focus-visible:outline-[var(--primary-blue)]"
          />
        </label>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={Boolean(pendingMessage) || !draft.trim()}
            className="rounded-xl bg-[var(--secondary-purple)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            Send
          </button>
        </div>
      </form>
    </aside>
  );
}
