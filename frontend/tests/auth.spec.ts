import { expect, test } from "@playwright/test";

test("the demo account can sign in, reload and sign out", async ({ page }) => {
  await page.goto("/");
  const signInHeading = page.getByRole("heading", { name: "Sign in to Kanban Studio" });
  const boardHeading = page.getByRole("heading", { name: "Kanban Studio", exact: true });
  await expect(signInHeading).toBeVisible();
  await expect(boardHeading).toHaveCount(0);

  await page.getByLabel("Username").fill("user");
  await page.getByLabel("Password").fill("incorrect");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Invalid username or password."
  );
  await expect(boardHeading).toHaveCount(0);

  await page.getByLabel("Password").fill("password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(boardHeading).toBeVisible();
  await page.reload();
  await expect(boardHeading).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(signInHeading).toBeVisible();
  await expect(boardHeading).toHaveCount(0);
  await page.reload();
  await expect(signInHeading).toBeVisible();
});
