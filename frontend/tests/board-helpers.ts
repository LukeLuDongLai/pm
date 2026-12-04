import { expect, type Locator, type Page } from "@playwright/test";
import type { BoardSnapshot } from "../src/lib/board-api";
import sampleBoard from "../src/lib/sample-board.json";

export async function mockBoard(page: Page) {
  let snapshot: BoardSnapshot = { board: structuredClone(sampleBoard), revision: 1 };
  await page.route("**/api/board", async (route) => {
    if (route.request().method() === "PUT") {
      const updated = route.request().postDataJSON() as BoardSnapshot;
      if (updated.revision !== snapshot.revision) {
        await route.fulfill({ status: 409 });
        return;
      }
      snapshot = { board: updated.board, revision: updated.revision + 1 };
    }
    await route.fulfill({ json: snapshot });
  });
  return {
    get current() { return snapshot; },
    setSnapshot(saved: BoardSnapshot) { snapshot = saved; },
  };
}

export async function signIn(page: Page) {
  await page.goto("/");
  await page.getByLabel("Username").fill("user");
  await page.getByLabel("Password").fill("password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Kanban Studio", exact: true })).toBeVisible();
}

export async function dragCard(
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
