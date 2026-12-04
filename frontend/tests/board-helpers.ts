import { expect, type Locator, type Page } from "@playwright/test";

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
