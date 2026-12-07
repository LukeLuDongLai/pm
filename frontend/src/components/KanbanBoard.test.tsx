import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { KanbanBoard } from "@/components/KanbanBoard";
import type { BoardSnapshot } from "@/lib/board-api";
import { initialData } from "@/lib/kanban";

const getFirstColumn = () => screen.getAllByTestId(/column-/i)[0];
const fetchBoard = vi.fn<typeof fetch>();
const seed = { board: initialData, revision: 1 };
const renderBoard = (onSessionExpired = vi.fn()) => render(<KanbanBoard onSessionExpired={onSessionExpired} />);
const boardAlert = () => screen.findByRole("alert");

beforeEach(() => {
  let saved: BoardSnapshot = seed;
  fetchBoard.mockReset().mockImplementation(async (_, options) => {
    if (options?.method === "PUT") {
      const { board, revision } = JSON.parse(String(options.body)) as BoardSnapshot;
      saved = { board, revision: revision + 1 };
    }
    return Response.json(saved);
  });
  vi.stubGlobal("fetch", fetchBoard);
});

afterEach(() => vi.unstubAllGlobals());

describe("KanbanBoard", () => {
  it("shows loading before rendering the five saved columns and eight cards", async () => {
    const loading = Promise.withResolvers<Response>();
    fetchBoard.mockReturnValueOnce(loading.promise);
    renderBoard();
    expect(screen.getByRole("status")).toHaveTextContent("Loading board");
    expect(screen.queryAllByTestId(/^column-/)).toHaveLength(0);
    loading.resolve(Response.json(seed));
    await screen.findByRole("heading", { name: "Kanban Studio" });
    expect(screen.getAllByTestId(/column-/i)).toHaveLength(5);
    expect(screen.getAllByTestId(/^card-/)).toHaveLength(8);
    for (const column of initialData.columns) {
      const rendered = within(screen.getByTestId(`column-${column.id}`));
      expect(rendered.getByLabelText("Column title")).toHaveValue(column.title);
      const titles = rendered.getAllByRole("heading").map((heading) => heading.textContent);
      expect(titles).toEqual(column.cardIds.map((id) => initialData.cards[id].title));
    }
  });

  it("offers a retry when loading fails", async () => {
    fetchBoard.mockResolvedValueOnce(new Response(null, { status: 500 }));
    renderBoard();
    expect(await boardAlert()).toHaveTextContent("Could not load the board");
    await userEvent.click(screen.getByRole("button", { name: "Reload board" }));
    expect(await screen.findByRole("heading", { name: "Kanban Studio" })).toBeVisible();
  });

  it("saves a column rename once when committed with Enter", async () => {
    renderBoard();
    await screen.findByRole("heading", { name: "Kanban Studio" });
    const column = getFirstColumn();
    const input = within(column).getByLabelText("Column title");
    const user = userEvent.setup();
    await user.clear(input);
    await user.type(input, "New Name");
    expect(input).toHaveValue("New Name");
    expect(fetchBoard).toHaveBeenCalledTimes(1);
    await user.keyboard("{Enter}");
    expect(await screen.findByText("New Name")).toBeInTheDocument();
    expect(fetchBoard).toHaveBeenCalledTimes(2);
    expect(JSON.parse(String(fetchBoard.mock.calls[1][1]?.body)).revision).toBe(1);
  });

  it("adds and removes a card", async () => {
    renderBoard();
    await screen.findByRole("heading", { name: "Kanban Studio" });
    const column = getFirstColumn();
    const addButton = within(column).getByRole("button", {
      name: /add a card/i,
    });
    await userEvent.click(addButton);

    const titleInput = within(column).getByPlaceholderText(/card title/i);
    await userEvent.type(titleInput, "New card");
    const detailsInput = within(column).getByPlaceholderText(/details/i);
    await userEvent.type(detailsInput, "Notes");

    await userEvent.click(within(column).getByRole("button", { name: /add card/i }));

    expect(await within(column).findByText("New card")).toBeInTheDocument();
    expect(within(column).getByText("Notes")).toBeInTheDocument();

    const deleteButton = within(column).getByRole("button", {
      name: "Delete New card",
    });
    await userEvent.click(deleteButton);

    expect(within(column).queryByText("New card")).not.toBeInTheDocument();
    expect(JSON.parse(String(fetchBoard.mock.calls[2][1]?.body)).revision).toBe(2);
  });

  it("saves a card added without details with empty details and shows a placeholder", async () => {
    renderBoard();
    await screen.findByRole("heading", { name: "Kanban Studio" });
    const column = within(getFirstColumn());
    await userEvent.click(column.getByRole("button", { name: "Add a card" }));
    await userEvent.type(column.getByLabelText("Card title"), "No notes");
    await userEvent.type(column.getByLabelText("Details"), "   ");
    await userEvent.click(column.getByRole("button", { name: "Add card" }));

    const heading = await column.findByRole("heading", { name: "No notes" });
    const submitted = JSON.parse(String(fetchBoard.mock.calls[1][1]?.body)) as BoardSnapshot;
    const added = Object.values(submitted.board.cards).find((saved) => saved.title === "No notes");
    expect(added?.details).toBe("");
    expect(within(heading.parentElement!).getByText("No details yet.")).toBeVisible();
  });

  it("keeps the draft and does not save when chat changed the card being edited", async () => {
    renderBoard();
    const user = userEvent.setup();
    await screen.findByRole("heading", { name: "Kanban Studio" });
    const card = within(screen.getByTestId("card-card-2"));
    await user.click(card.getByRole("button", { name: "Edit Gather customer signals" }));
    const title = card.getByLabelText("Card title");
    await user.clear(title);
    await user.type(title, "My title");

    const fromChat = structuredClone(seed);
    fromChat.board.cards["card-2"].details = "Details from chat";
    fromChat.revision = 2;
    fetchBoard.mockResolvedValueOnce(Response.json({ ...fromChat, reply: "Updated the details." }));
    await user.click(screen.getByRole("button", { name: "AI chat" }));
    await user.type(screen.getByRole("textbox", { name: "Message" }), "Update card-2 details");
    await user.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText("Updated the details.")).toBeVisible();

    await user.click(card.getByRole("button", { name: "Save card" }));
    expect(await card.findByRole("alert")).toHaveTextContent("This card changed while you were editing");
    expect(title).toHaveValue("My title");
    expect(fetchBoard).toHaveBeenCalledTimes(2);

    await user.click(card.getByRole("button", { name: "Save card" }));
    expect(await card.findByRole("heading", { name: "My title" })).toBeVisible();
    const submitted = JSON.parse(String(fetchBoard.mock.calls[2][1]?.body)) as BoardSnapshot;
    expect(submitted.revision).toBe(2);
    expect(submitted.board.cards["card-2"].title).toBe("My title");
  });

  it("prefills an edit, disables other saves while pending, and uses the returned card", async () => {
    renderBoard();
    await screen.findByRole("heading", { name: "Kanban Studio" });
    const card = within(screen.getByTestId("card-card-1"));
    await userEvent.click(card.getByRole("button", { name: "Edit Align roadmap themes" }));
    const title = card.getByLabelText("Card title");
    const details = card.getByLabelText("Details");
    expect(title).toHaveValue(initialData.cards["card-1"].title);
    expect(details).toHaveValue(initialData.cards["card-1"].details);
    await userEvent.clear(title);
    await userEvent.type(title, "Edited title");
    await userEvent.clear(details);
    await userEvent.type(details, "Edited details");

    const saving = Promise.withResolvers<Response>();
    fetchBoard.mockReturnValueOnce(saving.promise);
    await userEvent.click(card.getByRole("button", { name: "Save card" }));
    expect(screen.getByText("Saving board…")).toHaveAttribute("role", "status");
    expect(card.getByRole("button", { name: "Save card" })).toBeDisabled();
    const deleteOther = screen.getByRole("button", { name: "Delete Gather customer signals" });
    expect(deleteOther).toBeDisabled();
    await userEvent.click(deleteOther);
    expect(fetchBoard).toHaveBeenCalledTimes(2);
    const submitted = JSON.parse(String(fetchBoard.mock.calls[1][1]?.body)) as BoardSnapshot;
    expect(submitted.board.cards["card-1"]).toMatchObject({
      title: "Edited title",
      details: "Edited details",
    });
    submitted.board.cards["card-1"].title = "Title returned by server";
    saving.resolve(Response.json({ ...submitted, revision: 2 }));
    expect(await card.findByRole("heading", { name: "Title returned by server" })).toBeVisible();
    expect(card.getByText("Edited details")).toBeVisible();
  });

  it("keeps a failed card draft available and the last saved board visible", async () => {
    renderBoard();
    await screen.findByRole("heading", { name: "Kanban Studio" });
    const column = within(getFirstColumn());
    await userEvent.click(column.getByRole("button", { name: "Add a card" }));
    await userEvent.type(column.getByLabelText("Card title"), "Draft");
    fetchBoard.mockResolvedValueOnce(new Response(null, { status: 500 }));
    await userEvent.click(column.getByRole("button", { name: "Add card" }));

    expect(await boardAlert()).toHaveTextContent("Could not save your change");
    expect(column.getByLabelText("Card title")).toHaveValue("Draft");
    expect(column.queryByRole("heading", { name: "Draft" })).not.toBeInTheDocument();
    expect(column.getByRole("heading", { name: "Align roadmap themes" })).toBeVisible();
  });

  it("shows the latest board after a conflict", async () => {
    renderBoard();
    await screen.findByRole("heading", { name: "Kanban Studio" });
    const latest = structuredClone(seed);
    latest.board.columns[0].title = "Server title";
    latest.revision = 2;
    fetchBoard
      .mockResolvedValueOnce(new Response(null, { status: 409 }))
      .mockResolvedValueOnce(Response.json(latest));
    const input = within(getFirstColumn()).getByLabelText("Column title");
    await userEvent.clear(input);
    await userEvent.type(input, "Stale title{Enter}");

    expect(await boardAlert()).toHaveTextContent("The latest board is shown");
    expect(within(getFirstColumn()).getByLabelText("Column title")).toHaveValue("Server title");
  });

  it("keeps chat history and refreshes the board when a chat conflicts", async () => {
    renderBoard();
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "AI chat" }));
    const input = screen.getByRole("textbox", { name: "Message" });
    await user.type(input, "What is next?");
    fetchBoard.mockResolvedValueOnce(Response.json({ reply: "Review the next card." }));
    await user.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText("Review the next card.")).toBeVisible();

    const latest = structuredClone(seed);
    latest.board.columns[0].title = "Saved elsewhere";
    latest.revision = 2;
    fetchBoard
      .mockResolvedValueOnce(Response.json({ detail: "Board revision is out of date" }, { status: 409 }))
      .mockResolvedValueOnce(Response.json(latest));
    await user.type(input, "Move it to Done");
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(await boardAlert()).toHaveTextContent("Review the latest board and try again.");
    expect(input).toHaveValue("Move it to Done");
    expect(screen.getByText("Review the next card.")).toBeVisible();
    expect(within(getFirstColumn()).getByLabelText("Column title")).toHaveValue("Saved elsewhere");
  });

  it("keeps a newer manual board when an older chat snapshot arrives late", async () => {
    renderBoard();
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "AI chat" }));
    const chat = Promise.withResolvers<Response>();
    const older = structuredClone(seed);
    older.board.cards["card-1"].title = "Title from chat";
    older.revision = 2;
    const latest = structuredClone(older);
    latest.board.columns[0].title = "Latest board";
    latest.revision = 3;
    fetchBoard.mockReturnValueOnce(chat.promise);
    await user.type(screen.getByRole("textbox", { name: "Message" }), "Move the first card");
    await user.click(screen.getByRole("button", { name: "Send" }));

    fetchBoard
      .mockResolvedValueOnce(new Response(null, { status: 409 }))
      .mockResolvedValueOnce(Response.json(latest));
    const title = within(getFirstColumn()).getByLabelText("Column title");
    await user.clear(title);
    await user.type(title, "My edit{Enter}");
    expect(await screen.findByText("Latest board")).toBeVisible();

    chat.resolve(Response.json({ ...older, reply: "Moved the first card." }));
    expect(await screen.findByText("Moved the first card.")).toBeVisible();
    expect(within(getFirstColumn()).getByLabelText("Column title")).toHaveValue("Latest board");
  });

  it("reports an expired session during a save", async () => {
    const onSessionExpired = vi.fn();
    renderBoard(onSessionExpired);
    await screen.findByRole("heading", { name: "Kanban Studio" });
    fetchBoard.mockResolvedValueOnce(new Response(null, { status: 401 }));
    await userEvent.click(screen.getByRole("button", { name: "Delete Align roadmap themes" }));
    expect(onSessionExpired).toHaveBeenCalledOnce();
  });
});
