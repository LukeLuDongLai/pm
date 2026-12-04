import { expect, test } from "@playwright/test";
import { dragCard, mockBoard, signIn } from "./board-helpers";

test("keeps chat through collapse, refreshes the board, and leaves desktop dragging usable", async ({ page }) => {
  const board = await mockBoard(page);
  const requests: unknown[] = [];
  const first = Promise.withResolvers<void>();
  await page.route("**/api/chat", async (route) => {
    requests.push(route.request().postDataJSON());
    if (requests.length === 1) {
      await first.promise;
      await route.fulfill({ json: { reply: "QA micro-interactions is in Review." } });
    } else {
      const saved = structuredClone(board.current);
      saved.board.cards["card-6"].title = "Check keyboard interactions";
      saved.revision += 1;
      board.setSnapshot(saved);
      await route.fulfill({ json: { ...saved, reply: "Renamed the card." } });
    }
  });
  await signIn(page);
  const toggle = page.getByRole("button", { name: "AI chat" });
  const chat = page.getByRole("complementary", { name: "AI chat" });
  const backlog = page.getByTestId("column-col-backlog");
  const review = page.getByTestId("column-col-review");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(chat).toBeVisible();
  const panelBox = await chat.boundingBox();
  const backlogBox = await backlog.boundingBox();
  expect(panelBox!.x).toBeGreaterThan(backlogBox!.x + backlogBox!.width);
  const firstCard = backlog.getByTestId("card-card-1");
  const titleBox = await firstCard.getByRole("heading").boundingBox();
  const editBox = await firstCard.getByRole("button", { name: "Edit Align roadmap themes" }).boundingBox();
  expect(editBox!.y).toBeGreaterThan(titleBox!.y + titleBox!.height);
  await expect(chat.getByLabel("Message")).toBeFocused();

  await chat.getByLabel("Message").fill("What is in Review?");
  await chat.getByRole("button", { name: "Send" }).click();
  try {
    await expect(chat.getByRole("status")).toHaveText("Waiting for a reply…");
    await expect(chat.getByRole("button", { name: "Send" })).toBeDisabled();
    await chat.getByRole("button", { name: "Close chat" }).click();
    await expect(toggle).toBeFocused();
    await expect(chat).toBeHidden();
  } finally {
    first.resolve();
  }
  await toggle.click();
  await expect(chat.getByText("QA micro-interactions is in Review.")).toBeVisible();
  await chat.getByLabel("Message").fill("Rename it to Check keyboard interactions");
  await chat.getByRole("button", { name: "Send" }).click();
  await expect(chat.getByText("Renamed the card.")).toBeVisible();
  await expect(review.getByRole("heading", { name: "Check keyboard interactions" })).toBeVisible();
  expect(requests).toEqual([
    { message: "What is in Review?", history: [] },
    {
      message: "Rename it to Check keyboard interactions",
      history: [
        { role: "user", content: "What is in Review?" },
        { role: "assistant", content: "QA micro-interactions is in Review." },
      ],
    },
  ]);

  await dragCard(page, backlog.getByTestId("card-card-1"), review.getByTestId("card-card-6"));
  await expect(review.getByTestId("card-card-1")).toBeVisible();
  expect(board.current.revision).toBe(3);

  await page.reload();
  await expect(review.getByTestId("card-card-1")).toBeVisible();
  await toggle.click();
  await expect(chat.getByText("Ask about the board or request a card change.")).toBeVisible();
  await expect(chat.getByText("Renamed the card.")).toHaveCount(0);
});

test("shows mobile chat above the board, retries an error, and resets after sign-out", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockBoard(page);
  let attempts = 0;
  await page.route("**/api/chat", async (route) => {
    attempts += 1;
    if (attempts === 1) {
      await route.fulfill({ status: 502, json: { detail: "OpenRouter returned HTTP 429." } });
    } else {
      await route.fulfill({ json: { reply: "The first column is Backlog." } });
    }
  });
  await signIn(page);
  const open = page.getByRole("button", { name: "AI chat" });
  const chat = page.getByRole("complementary", { name: "AI chat" });
  await open.click();
  const panelBox = await chat.boundingBox();
  const backlogBox = await page.getByTestId("column-col-backlog").boundingBox();
  expect(panelBox!.y + panelBox!.height).toBeLessThan(backlogBox!.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);

  const message = chat.getByLabel("Message");
  const send = chat.getByRole("button", { name: "Send" });
  await message.fill("What is the first column?");
  await send.click();
  await expect(chat.getByRole("alert")).toHaveText("OpenRouter returned HTTP 429.");
  await expect(message).toHaveValue("What is the first column?");
  await send.click();
  await expect(chat.getByText("The first column is Backlog.")).toBeVisible();
  await expect(chat.getByRole("alert")).toHaveCount(0);

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(chat).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Sign in to Kanban Studio" })).toBeVisible();
  await page.getByLabel("Username").fill("user");
  await page.getByLabel("Password").fill("password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await open.click();
  await expect(message).toBeEmpty();
  await expect(chat.getByText("The first column is Backlog.")).toHaveCount(0);
});
