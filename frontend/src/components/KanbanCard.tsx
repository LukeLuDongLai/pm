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
  const [editing, setEditing] = useState(false);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: card.id, disabled: { draggable: saving || editing, droppable: false } });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={clsx(
        "@container rounded-2xl border border-transparent bg-white px-4 py-4 shadow-[0_12px_24px_rgba(3,33,71,0.08)]",
        "transition-all duration-150",
        isDragging && "opacity-60 shadow-[0_18px_32px_rgba(3,33,71,0.16)]"
      )}
      {...(editing ? {} : attributes)}
      {...listeners}
      data-testid={`card-${card.id}`}
    >
      {editing ? (
        <CardForm
          initialTitle={card.title}
          initialDetails={card.details}
          submitLabel="Save card"
          onSave={(title, details) => onEdit(card.id, title, details)}
          onClose={() => setEditing(false)}
        />
      ) : (
        <div className="flex flex-col gap-3 @min-[11.5rem]:flex-row @min-[11.5rem]:items-start @min-[11.5rem]:justify-between">
          <div className="min-w-0 wrap-anywhere">
            <h4 className="font-display text-base font-semibold text-[var(--navy-dark)]">
              {card.title}
            </h4>
            <p className="mt-2 text-sm leading-6 text-[var(--gray-text)]">
              {card.details}
            </p>
          </div>
          <div className="flex shrink-0 justify-end @min-[11.5rem]:flex-col @min-[11.5rem]:items-end">
            <button type="button" className={actionClass} onClick={() => setEditing(true)} aria-label={`Edit ${card.title}`}>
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
