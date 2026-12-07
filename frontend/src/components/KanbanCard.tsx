import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import clsx from "clsx";
import { CardForm } from "@/components/CardForm";
import type { Card } from "@/lib/kanban";

type KanbanCardProps = {
  card: Card;
  saving: boolean;
  onEdit: (cardId: string, title: string, details: string) => Promise<boolean>;
  onDelete: (cardId: string) => void;
};

const actionClass = "rounded-full border border-transparent px-2 py-1 text-xs font-semibold text-[var(--gray-text)] transition hover:border-[var(--stroke)] hover:text-[var(--navy-dark)]";

export const KanbanCard = ({ card, saving, onEdit, onDelete }: KanbanCardProps) => {
  const [editedFrom, setEditedFrom] = useState<Card | null>(null);
  const [conflict, setConflict] = useState(false);
  const editing = editedFrom !== null;
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: card.id, disabled: { draggable: saving || editing, droppable: false } });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  function startEditing() {
    setEditedFrom(card);
    setConflict(false);
  }

  function save(title: string, details: string) {
    if (editedFrom && (editedFrom.title !== card.title || editedFrom.details !== card.details)) {
      setEditedFrom(card);
      setConflict(true);
      return Promise.resolve(false);
    }
    return onEdit(card.id, title, details);
  }

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={clsx(
        "@container rounded-2xl border border-transparent bg-white px-4 py-4 shadow-[0_12px_24px_rgba(3,33,71,0.08)]",
        "transition-all duration-150",
        isDragging && "opacity-60 shadow-[0_18px_32px_rgba(3,33,71,0.16)]"
      )}
      {...listeners}
      data-testid={`card-${card.id}`}
    >
      {editing ? (
        <>
          {conflict && (
            <p role="alert" className="mb-3 text-xs font-medium leading-5 text-[var(--secondary-purple)]">
              This card changed while you were editing. Your draft is kept. Save again to replace the latest version.
            </p>
          )}
          <CardForm
            initialTitle={editedFrom.title}
            initialDetails={editedFrom.details}
            submitLabel="Save card"
            onSave={save}
            onClose={() => setEditedFrom(null)}
          />
        </>
      ) : (
        <div className="flex flex-col gap-3 @min-[11.5rem]:flex-row @min-[11.5rem]:items-start @min-[11.5rem]:justify-between">
          <div className="min-w-0 wrap-anywhere">
            <h4 className="font-display text-base font-semibold text-[var(--navy-dark)]">
              {card.title}
            </h4>
            <p className={clsx("mt-2 text-sm leading-6 text-[var(--gray-text)]", !card.details && "italic")}>
              {card.details || "No details yet."}
            </p>
          </div>
          <div className="flex shrink-0 justify-end @min-[11.5rem]:flex-col @min-[11.5rem]:items-end">
            <button
              type="button"
              ref={setActivatorNodeRef}
              className={clsx(actionClass, "sr-only focus-visible:not-sr-only")}
              {...attributes}
              aria-label={`Move ${card.title}`}
            >
              Move
            </button>
            <button type="button" className={actionClass} onClick={startEditing} aria-label={`Edit ${card.title}`}>
              Edit
            </button>
            <button type="button" className={actionClass} onClick={() => onDelete(card.id)} aria-label={`Delete ${card.title}`}>
              Remove
            </button>
          </div>
        </div>
      )}
    </article>
  );
};
