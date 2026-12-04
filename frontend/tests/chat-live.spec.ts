import { expect, test } from "@playwright/test";
import { signIn } from "./board-helpers";

test.skip(
  process.env.PLAYWRIGHT_LIVE_CHAT !== "1" || !process.env.PLAYWRIGHT_BASE_URL,
  "Set PLAYWRIGHT_LIVE_CHAT=1 and point PLAYWRIGHT_BASE_URL at a disposable app with the sample board and OpenRouter configured."
);

test("answers a board question and persists a live AI batch after reload", async ({ page }) => {
  test.setTimeout(120_000);
  await signIn(page);
  const snapshot = await (await page.request.get("/api/board")).json();
  expect(snapshot.revision).toBe(1);
  expect(Object.keys(snapshot.board.cards)).toHaveLength(8);

  const open = page.getByRole("button", { name: "AI chat" });
  const chat = page.getByRole("complementary", { name: "AI chat" });
  const conversation = chat.getByRole("log", { name: "Conversation" });
  const message = chat.getByLabel("Message");
  const send = chat.getByRole("button", { name: "Send" });
  async function sendMessage(text: string) {
    await message.fill(text);
    const reply = page.waitForResponse((response) => response.url().endsWith("/api/chat"), { timeout: 45_000 });
    await send.click();
    const response = await reply;
    expect(response.ok(), `Chat returned HTTP ${response.status()}: ${await response.text()}`).toBe(true);
  }

  await open.click();
  await sendMessage("Which card is in Review? Only answer the question.");
  await expect(conversation.getByText(/QA micro-interactions/i)).toBeVisible();
  expect((await (await page.request.get("/api/board")).json()).revision).toBe(1);

  await sendMessage(
    'Create a card titled "Prepare demo" in Backlog with details "Run through each board action". ' +
    'Rename "Align roadmap themes" to "Align demo themes", keeping its details. ' +
    'Move "Design card layout" to Review. Apply all three changes.'
  );
  const backlog = page.getByTestId("column-col-backlog");
  const review = page.getByTestId("column-col-review");
  const created = backlog.getByRole("heading", { name: "Prepare demo" });
  const renamed = backlog.getByRole("heading", { name: "Align demo themes" });
  const moved = review.getByRole("heading", { name: "Design card layout" });
  await expect(created).toBeVisible();
  await expect(renamed).toBeVisible();
  await expect(moved).toBeVisible();
  expect((await (await page.request.get("/api/board")).json()).revision).toBe(2);

  await page.reload();
  await expect(created).toBeVisible();
  await expect(renamed).toBeVisible();
  await expect(moved).toBeVisible();
  await open.click();
  await expect(conversation.getByText("Ask about the board or request a card change.")).toBeVisible();
  await expect(conversation.getByText(/QA micro-interactions/i)).toHaveCount(0);
});
