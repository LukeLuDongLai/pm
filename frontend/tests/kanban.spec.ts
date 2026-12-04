import { expect, test } from "@playwright/test";
import type { BoardSnapshot } from "../src/lib/board-api";
import sampleBoard from "../src/lib/sample-board.json";
import { dragCard, signIn } from "./board-helpers";

test.beforeEach(async ({ page }) => {
  let snapshot: BoardSnapshot = { board: sampleBoard, revision: 1 };
  await page.route("**/api/board", async (route) => {
    if (route.request().method() === "PUT") {
      const updated = route.request().postDataJSON() as BoardSnapshot;
      snapshot = { board: updated.board, revision: updated.revision + 1 };
    }
    await route.fulfill({ json: snapshot });
  });
});

test("loads the sample board and its assets", async ({ page }) => {
  const failedRequests: string[] = [];
  const assetTypes = new Set<string>();
  page.on("requestfailed", (request) => failedRequests.push(request.url()));
  page.on("response", (response) => {
    if (response.status() >= 400 && !response.url().endsWith("/api/auth/session")) {
      failedRequests.push(`${response.status()} ${response.url()}`);
    }
    if (response.ok() && response.url().includes("/_next/static/")) {
      assetTypes.add(response.request().resourceType());
    }
  });

  await signIn(page);
  await expect(page.getByRole("heading", { name: "Kanban Studio" })).toBeVisible();
  await expect(page.locator('[data-testid^="column-"]')).toHaveCount(5);
  await expect(page.locator('[data-testid^="card-"]')).toHaveCount(8);
  await expect(page.getByTestId("card-card-1")).toHaveAccessibleDescription(
    /to pick up a draggable item/i
  );
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await expect(await page.request.get("/favicon.ico")).toBeOK();
  expect(failedRequests).toEqual([]);
  expect([...assetTypes]).toEqual(
    expect.arrayContaining(["script", "stylesheet", "font"])
  );
});

test("commits a column rename when the input loses focus", async ({ page }) => {
  await signIn(page);
  const backlog = page.getByTestId("column-col-backlog");
  await backlog.getByRole("textbox", { name: "Column title" }).fill("Incoming");
  await backlog.getByRole("textbox", { name: "Column title" }).press("Tab");
  await expect(page.getByText("Incoming", { exact: true })).toBeVisible();
});

test("adds and removes a card", async ({ page }) => {
  await signIn(page);
  const backlog = page.getByTestId("column-col-backlog");
  await backlog.getByRole("button", { name: /add a card/i }).click();
  await backlog.getByPlaceholder("Card title").fill("Playwright card");
  await backlog.getByPlaceholder("Details").fill("Added via e2e.");
  await backlog.getByRole("button", { name: /add card/i }).click();
  const title = backlog.getByRole("heading", { name: "Playwright card" });
  await expect(title).toBeVisible();
  await expect(backlog.getByText("Added via e2e.")).toBeVisible();
  await backlog
    .getByRole("button", { name: "Delete Playwright card", exact: true })
    .click();
  await expect(title).toHaveCount(0);
});

test("reorders cards within a column", async ({ page }) => {
  await signIn(page);
  const backlog = page.getByTestId("column-col-backlog");
  await dragCard(
    page,
    backlog.getByTestId("card-card-2"),
    backlog.getByTestId("card-card-1")
  );
  await expect(backlog.getByRole("heading")).toHaveText([
    "Gather customer signals",
    "Align roadmap themes",
  ]);
});

test("moves a card between columns", async ({ page }) => {
  await signIn(page);
  const backlog = page.getByTestId("column-col-backlog");
  const review = page.getByTestId("column-col-review");
  await dragCard(
    page,
    backlog.getByTestId("card-card-1"),
    review.getByTestId("card-card-6")
  );
  await expect(review.getByTestId("card-card-1")).toBeVisible();
  await expect(backlog.getByTestId("card-card-1")).toHaveCount(0);
});

test("drops a card into an empty column", async ({ page }) => {
  await signIn(page);
  const review = page.getByTestId("column-col-review");
  await review
    .getByRole("button", { name: "Delete QA micro-interactions", exact: true })
    .click();
  const dropTarget = review.getByText("Drop a card here");
  await expect(dropTarget).toBeVisible();
  await dragCard(page, page.getByTestId("card-card-1"), dropTarget);
  await expect(review.getByTestId("card-card-1")).toBeVisible();
});

for (const { id, title, source } of [
  { id: "discovery", title: "Prototype analytics view", source: "card-1" },
  { id: "review", title: "QA micro-interactions", source: "card-4" },
]) {
  test(`drops near the left edge of an empty ${id} column`, async ({ page }) => {
    await signIn(page);
    const column = page.getByTestId(`column-col-${id}`);
    await column.getByRole("button", { name: `Delete ${title}`, exact: true }).click();
    await expect(column.getByText("Drop a card here")).toBeVisible();
    await dragCard(page, page.getByTestId(`card-${source}`), column, { x: 8, y: 145 });
    await expect(column.getByTestId(`card-${source}`)).toBeVisible();
  });
}
