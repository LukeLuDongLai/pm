import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ChatSidebar } from "@/components/ChatSidebar";

const fetchChat = vi.fn<typeof fetch>();
const sidebarProps = () => ({ id: "chat", open: true, onClose: vi.fn(), onSnapshot: vi.fn(), onSessionExpired: vi.fn() });
const panel = () => within(screen.getByRole("complementary", { name: "AI chat" }));

beforeEach(() => {
  fetchChat.mockReset();
  vi.stubGlobal("fetch", fetchChat);
});

afterEach(() => vi.unstubAllGlobals());

it("keeps completed turns through collapse and sends them with the follow-up", async () => {
  const firstReply = Promise.withResolvers<Response>();
  fetchChat.mockReturnValueOnce(firstReply.promise).mockResolvedValueOnce(Response.json({ reply: "Yes, it is visible." }));
  const props = sidebarProps();
  const { rerender } = render(<ChatSidebar {...props} />);
  const user = userEvent.setup();
  const input = panel().getByLabelText("Message");
  await user.type(input, "  What is in Review?  ");
  await user.click(panel().getByRole("button", { name: "Send" }));

  expect(panel().getByRole("status")).toHaveTextContent("Waiting for a reply");
  expect(panel().getByText("What is in Review?")).toBeVisible();
  expect(panel().getByRole("button", { name: "Send" })).toBeDisabled();
  expect(JSON.parse(String(fetchChat.mock.calls[0][1]?.body))).toEqual({ message: "What is in Review?", history: [] });

  rerender(<ChatSidebar {...props} open={false} />);
  expect(screen.queryByRole("complementary", { name: "AI chat" })).not.toBeInTheDocument();
  await act(async () => firstReply.resolve(Response.json({ reply: "QA micro-interactions." })));
  rerender(<ChatSidebar {...props} />);
  expect(panel().getByText("QA micro-interactions.")).toBeVisible();
  expect(panel().queryByRole("status")).not.toBeInTheDocument();
  expect(props.onSnapshot).not.toHaveBeenCalled();

  await user.type(input, "And is it visible?");
  await user.click(panel().getByRole("button", { name: "Send" }));
  expect(await panel().findByText("Yes, it is visible.")).toBeVisible();
  expect(JSON.parse(String(fetchChat.mock.calls[1][1]?.body))).toEqual({
    message: "And is it visible?",
    history: [
      { role: "user", content: "What is in Review?" },
      { role: "assistant", content: "QA micro-interactions." },
    ],
  });
});

it("keeps a failed draft and retries it without adding a failed turn to history", async () => {
  fetchChat
    .mockResolvedValueOnce(Response.json({ detail: "OpenRouter returned HTTP 429." }, { status: 502 }))
    .mockResolvedValueOnce(Response.json({ reply: "Done." }));
  render(<ChatSidebar {...sidebarProps()} />);
  const user = userEvent.setup();
  const input = panel().getByLabelText("Message");
  await user.type(input, "What is in Review?");
  await user.click(panel().getByRole("button", { name: "Send" }));

  expect(await panel().findByRole("alert")).toHaveTextContent("OpenRouter returned HTTP 429.");
  expect(input).toHaveValue("What is in Review?");
  await user.click(panel().getByRole("button", { name: "Send" }));

  expect(await panel().findByText("Done.")).toBeVisible();
  expect(panel().queryByRole("alert")).not.toBeInTheDocument();
  expect(JSON.parse(String(fetchChat.mock.calls[1][1]?.body))).toEqual({ message: "What is in Review?", history: [] });
});

it("aborts an in-flight chat on unmount and discards a late response", async () => {
  const reply = Promise.withResolvers<Response>();
  fetchChat.mockReturnValueOnce(reply.promise);
  const props = sidebarProps();
  const { unmount } = render(<ChatSidebar {...props} />);
  const user = userEvent.setup();
  await user.type(panel().getByLabelText("Message"), "Move the first card");
  await user.click(panel().getByRole("button", { name: "Send" }));
  const signal = fetchChat.mock.calls[0][1]?.signal;

  unmount();
  expect(signal?.aborted).toBe(true);
  await act(async () => reply.resolve(Response.json({ reply: "Moved.", board: {}, revision: 2 })));
  expect(props.onSnapshot).not.toHaveBeenCalled();
  expect(props.onSessionExpired).not.toHaveBeenCalled();
});

it("returns to sign-in when chat reports an expired session", async () => {
  fetchChat.mockResolvedValueOnce(Response.json({ detail: "Sign in required" }, { status: 401 }));
  const props = sidebarProps();
  render(<ChatSidebar {...props} />);
  const user = userEvent.setup();
  await user.type(panel().getByLabelText("Message"), "What is in Review?");
  await user.click(panel().getByRole("button", { name: "Send" }));

  expect(props.onSessionExpired).toHaveBeenCalledOnce();
  expect(panel().queryByRole("alert")).not.toBeInTheDocument();
});
