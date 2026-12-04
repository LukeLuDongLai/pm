import { expect, test } from "@playwright/test";
import type { BoardSnapshot } from "../src/lib/board-api";
import { dragCard, signIn } from "./board-helpers";

test.skip(
  process.env.PLAYWRIGHT_PERSISTENCE !== "1" || !process.env.PLAYWRIGHT_BASE_URL,
  "Set PLAYWRIGHT_PERSISTENCE=1 and point PLAYWRIGHT_BASE_URL at a disposable app with a fresh database."
);

test("persists renames, card edits, drag-and-drop and removal", async ({ page }) => {
  await signIn(page);
  const backlog = page.getByTestId("column-col-backlog");
  const review = page.getByTestId("column-col-review");
  const title = backlog.getByRole("textbox", { name: "Column title" });
  await title.fill("Incoming");
  await title.press("Enter");
  await expect(page.getByText("Incoming", { exact: true })).toBeVisible();

  await backlog.getByRole("button", { name: "Add a card" }).click();
  await backlog.getByLabel("Card title").fill("Draft persistence card");
  await backlog.getByLabel("Details").fill("Original details");
  await backlog.getByRole("button", { name: "Add card", exact: true }).click();
  await backlog.getByRole("button", { name: "Edit Draft persistence card", exact: true }).click();
  await backlog.getByLabel("Card title").fill("Saved persistence card");
  await backlog.getByLabel("Details").fill("Updated details");
  await backlog.getByRole("button", { name: "Save card", exact: true }).click();
  await expect(backlog.getByRole("heading", { name: "Saved persistence card" })).toBeVisible();
  await expect(backlog.getByText("Updated details")).toBeVisible();

  await dragCard(page, backlog.getByTestId("card-card-2"), backlog.getByTestId("card-card-1"));
  await expect(backlog.getByRole("heading")).toHaveText([
    "Gather customer signals", "Align roadmap themes", "Saved persistence card",
  ]);
  await dragCard(page, backlog.getByTestId("card-card-1"), review.getByTestId("card-card-6"));
  await expect(review.getByTestId("card-card-1")).toBeVisible();

  await page.reload();
  await expect(title).toHaveValue("Incoming");
  await expect(review.getByTestId("card-card-1")).toBeVisible();
  await expect(backlog.getByText("Updated details")).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Sign in to Kanban Studio" })).toBeVisible();
  await signIn(page);
  await expect(title).toHaveValue("Incoming");
  await expect(review.getByTestId("card-card-1")).toBeVisible();
  await expect(backlog.getByRole("heading")).toHaveText([
    "Gather customer signals", "Saved persistence card",
  ]);

  await backlog.getByRole("button", { name: "Delete Saved persistence card", exact: true }).click();
  await expect(backlog.getByRole("heading", { name: "Saved persistence card" })).toHaveCount(0);
  await page.reload();
  await expect(title).toHaveValue("Incoming");
  await expect(backlog.getByRole("heading")).toHaveText(["Gather customer signals"]);
});

test("refreshes the saved board when another request wins a revision conflict", async ({ page }) => {
  await signIn(page);
  const current = await page.request.get("/api/board");
  expect(current.ok()).toBe(true);
  const snapshot = (await current.json()) as BoardSnapshot;
  snapshot.board.columns[3].title = "Ready for review";
  expect((await page.request.put("/api/board", { data: snapshot })).ok()).toBe(true);

  const review = page.getByTestId("column-col-review");
  const title = review.getByRole("textbox", { name: "Column title" });
  await title.fill("Stale rename");
  await title.press("Enter");
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(/the latest board is shown/i);
  await expect(title).toHaveValue("Ready for review");
});
