"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import clsx from "clsx";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  pointerWithin,
  type CollisionDetection,
  type DragEndEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { KanbanColumn } from "@/components/KanbanColumn";
import { KanbanCardPreview } from "@/components/KanbanCardPreview";
import { ChatSidebar } from "@/components/ChatSidebar";
import { BoardRequestError, requestBoard, type BoardSnapshot } from "@/lib/board-api";
import { createId, moveCard, type BoardData } from "@/lib/kanban";

// Keyboard drags have no pointer coordinates, so they target the nearest card or column.
const detectCollisions: CollisionDetection = (args) =>
  args.pointerCoordinates ? pointerWithin(args) : closestCorners(args);

const expired = (error: unknown) =>
  error instanceof BoardRequestError && error.status === 401;

export const KanbanBoard = ({ onSessionExpired }: { onSessionExpired: () => void }) => {
  const [snapshot, setSnapshot] = useState<BoardSnapshot | null>(null);
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [reloadRequired, setReloadRequired] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const currentRequest = useRef<AbortController | null>(null);
  const saveInProgress = useRef(false);
  const chatToggle = useRef<HTMLButtonElement>(null);
  const dragContextId = useId();
  const chatId = useId();

  const acceptSnapshot = useCallback((incoming: BoardSnapshot) => {
    setSnapshot((current) => !current || incoming.revision > current.revision ? incoming : current);
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    const request = new AbortController();
    currentRequest.current = request;

    requestBoard({ signal: request.signal })
      .then((loaded) => {
        if (request.signal.aborted) return;
        acceptSnapshot(loaded);
        setReloadRequired(false);
      })
      .catch((cause) => {
        if (request.signal.aborted) return;
        if (expired(cause)) onSessionExpired();
        else setError("Could not load the board. Try again.");
      });

    return () => request.abort();
  }, [acceptSnapshot, loadAttempt, onSessionExpired]);

  function reloadBoard() {
    setError("");
    setLoadAttempt((attempt) => attempt + 1);
  }

  if (!snapshot) {
    return (
      <main className="mx-auto max-w-md space-y-4 p-8">
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button
              type="button"
              className="rounded-xl bg-[var(--secondary-purple)] px-4 py-2 font-semibold text-white"
              onClick={reloadBoard}
            >
              Reload board
            </button>
          </>
        ) : (
          <p role="status">Loading board…</p>
        )}
      </main>
    );
  }

  const { board, revision } = snapshot;

  async function saveBoard(nextBoard: BoardData): Promise<boolean> {
    const signal = currentRequest.current?.signal;
    if (!signal || signal.aborted || saveInProgress.current || reloadRequired) return false;
    saveInProgress.current = true;
    setSaving(true);
    setError("");

    try {
      const saved = await requestBoard({
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ board: nextBoard, revision }),
        signal,
      });
      if (signal.aborted) return false;
      acceptSnapshot(saved);
      return true;
    } catch (cause) {
      if (signal.aborted) return false;
      if (expired(cause)) {
        onSessionExpired();
      } else if (cause instanceof BoardRequestError && cause.status === 409) {
        try {
          const latest = await requestBoard({ signal });
          if (signal.aborted) return false;
          acceptSnapshot(latest);
          setError("Your change could not be saved because the board changed. The latest board is shown.");
        } catch (refreshError) {
          if (signal.aborted) return false;
          if (expired(refreshError)) onSessionExpired();
          else {
            setReloadRequired(true);
            setError("Your change could not be saved. Reload the board to get the latest version.");
          }
        }
      } else {
        setError("Could not save your change. Try again.");
      }
      return false;
    } finally {
      saveInProgress.current = false;
      if (!signal.aborted) setSaving(false);
    }
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveCardId(null);
    if (!over || active.id === over.id) return;

    const columns = moveCard(board.columns, String(active.id), String(over.id));
    if (columns !== board.columns) void saveBoard({ ...board, columns });
  }

  function handleRenameColumn(columnId: string, title: string) {
    return saveBoard({
      ...board,
      columns: board.columns.map((column) =>
        column.id === columnId ? { ...column, title } : column
      ),
    });
  }

  function handleAddCard(columnId: string, title: string, details: string) {
    const id = createId("card");
    return saveBoard({
      cards: { ...board.cards, [id]: { id, title, details } },
      columns: board.columns.map((column) =>
        column.id === columnId ? { ...column, cardIds: [...column.cardIds, id] } : column
      ),
    });
  }

  async function handleEditCard(cardId: string, title: string, details: string) {
    const card = board.cards[cardId];
    if (card.title === title && card.details === details) return true;
    return saveBoard({ ...board, cards: { ...board.cards, [cardId]: { ...card, title, details } } });
  }

  function handleDeleteCard(columnId: string, cardId: string) {
    const cards = { ...board.cards };
    delete cards[cardId];
    void saveBoard({
      cards,
      columns: board.columns.map((column) =>
        column.id === columnId
          ? { ...column, cardIds: column.cardIds.filter((id) => id !== cardId) }
          : column
      ),
    });
  }

  const activeCard = activeCardId ? board.cards[activeCardId] : null;
  const boardDisabled = saving || reloadRequired;

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute left-0 top-0 h-[420px] w-[420px] -translate-x-1/3 -translate-y-1/3 rounded-full bg-[radial-gradient(circle,_rgba(32,157,215,0.25)_0%,_rgba(32,157,215,0.05)_55%,_transparent_70%)]" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-[520px] w-[520px] translate-x-1/4 translate-y-1/4 rounded-full bg-[radial-gradient(circle,_rgba(117,57,145,0.18)_0%,_rgba(117,57,145,0.05)_55%,_transparent_75%)]" />

      <main className="relative mx-auto flex min-h-screen max-w-[1500px] flex-col gap-10 px-6 pb-16 pt-12">
        <header className="flex flex-col gap-6 rounded-[32px] border border-[var(--stroke)] bg-white/80 p-8 shadow-[var(--shadow)] backdrop-blur">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[var(--gray-text)]">
                Single Board Kanban
              </p>
              <h1 className="mt-3 font-display text-4xl font-semibold text-[var(--navy-dark)]">
                Kanban Studio
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--gray-text)]">
                Keep momentum visible. Rename columns, drag cards between stages,
                and capture quick notes without getting buried in settings.
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--stroke)] bg-[var(--surface)] px-5 py-4">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--gray-text)]">
                Focus
              </p>
              <p className="mt-2 text-lg font-semibold text-[var(--primary-blue)]">
                One board. Five columns. Zero clutter.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {board.columns.map((column) => (
              <div
                key={column.id}
                className="flex items-center gap-2 rounded-full border border-[var(--stroke)] px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--navy-dark)]"
              >
                <span className="h-2 w-2 rounded-full bg-[var(--accent-yellow)]" />
                {column.title}
              </div>
            ))}
            <button
              ref={chatToggle}
              type="button"
              aria-expanded={chatOpen}
              aria-controls={chatId}
              onClick={() => setChatOpen((open) => !open)}
              className="ml-auto rounded-xl bg-[var(--secondary-purple)] px-4 py-2 text-sm font-semibold text-white"
            >
              AI chat
            </button>
          </div>
          {error && <p role="alert" className="text-sm text-[var(--navy-dark)]">{error}</p>}
          {reloadRequired && (
            <button type="button" className="self-start text-sm font-semibold underline" onClick={reloadBoard}>
              Reload board
            </button>
          )}
          {saving && <p role="status" className="text-sm text-[var(--navy-dark)]">Saving board…</p>}
        </header>

        <div className={clsx("grid min-w-0 items-start gap-6", chatOpen && "xl:grid-cols-[minmax(0,1fr)_20rem]")}>
          <div className={clsx("min-w-0", chatOpen && "xl:overflow-x-auto xl:pb-4")}>
            <DndContext
              id={dragContextId}
              sensors={sensors}
              collisionDetection={detectCollisions}
              onDragStart={({ active }) => setActiveCardId(String(active.id))}
              onDragEnd={handleDragEnd}
              onDragCancel={() => setActiveCardId(null)}
            >
              <fieldset
                disabled={boardDisabled}
                className={clsx("grid min-w-0 gap-6 lg:grid-cols-5", chatOpen && "xl:min-w-[980px] xl:gap-4")}
              >
                {board.columns.map((column) => (
                  <KanbanColumn
                    key={column.id}
                    column={column}
                    cards={column.cardIds.map((cardId) => board.cards[cardId])}
                    saving={boardDisabled}
                    onRename={handleRenameColumn}
                    onAddCard={handleAddCard}
                    onEditCard={handleEditCard}
                    onDeleteCard={handleDeleteCard}
                  />
                ))}
              </fieldset>
              <DragOverlay>
                {activeCard ? (
                  <div className="w-[260px]">
                    <KanbanCardPreview card={activeCard} />
                  </div>
                ) : null}
              </DragOverlay>
            </DndContext>
          </div>
          <ChatSidebar
            id={chatId}
            open={chatOpen}
            onClose={() => {
              setChatOpen(false);
              chatToggle.current?.focus();
            }}
            onSnapshot={acceptSnapshot}
            onSessionExpired={onSessionExpired}
          />
        </div>
      </main>
    </div>
  );
};
