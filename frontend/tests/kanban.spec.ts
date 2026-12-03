import { expect, test, type Locator, type Page } from "@playwright/test";

async function signIn(page: Page) {
  await page.goto("/");
  await page.getByLabel("Username").fill("user");
  await page.getByLabel("Password").fill("password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Kanban Studio", exact: true })).toBeVisible();
}

async function dragCard(
  page: Page,
  card: Locator,
  target: Locator,
  position?: { x: number; y: number }
) {
  const cardBox = await card.boundingBox();
  const targetBox = await target.boundingBox();
  if (!cardBox || !targetBox) {
    throw new Error("Unable to resolve drag coordinates.");
  }

  await page.mouse.move(
    cardBox.x + cardBox.width / 2,
    cardBox.y + cardBox.height / 2
  );
  await page.mouse.down();
  await page.mouse.move(
    targetBox.x + (position?.x ?? targetBox.width / 2),
    targetBox.y + (position?.y ?? targetBox.height / 2),
    { steps: 12 }
  );
  await page.mouse.up();
}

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

test("renames a column", async ({ page }) => {
  await signIn(page);
  const backlog = page.getByTestId("column-col-backlog");
  await backlog.getByRole("textbox", { name: "Column title" }).fill("Incoming");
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
