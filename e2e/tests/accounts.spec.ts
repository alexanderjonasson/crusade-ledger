import { expect, test } from "@playwright/test";

test("register, save and share an army, then delete the account", async ({ page, browser, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const email = `e2e-${Date.now()}@example.test`;
  const password = "e2e password that is long";

  // Register
  await page.goto("/");
  await page.getByText("Log in to save armies").click();
  await page.getByRole("tab", { name: "Create account" }).click();
  await page.getByLabel("Display name").fill("Playwright");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("No saved armies yet")).toBeVisible();

  // Build and save an army
  await page.goto("/");
  await page.getByRole("button", { name: /^Orks, \d+ units$/ }).click();
  await page.getByRole("button", { name: "Add Warboss to army" }).click();
  await page.getByRole("button", { name: "Add Boyz to army" }).click();
  await page.getByRole("button", { name: /Your army: / }).click();
  await page.getByRole("button", { name: "Save to my armies" }).click();
  await page.getByLabel("Army name").fill("Waaagh Test");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Saved to your armies")).toBeVisible();

  // Share it, and open the link as a visitor who is not logged in
  await page.getByRole("button", { name: "Share link" }).click();
  await expect(page.getByText("Link copied!")).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toMatch(/\/shared\/[A-Za-z0-9_-]+$/);
  const sharePath = new URL(link).pathname;

  const visitor = await browser.newPage();
  await visitor.goto(sharePath);
  await expect(visitor.getByText("Waaagh Test")).toBeVisible();

  // Delete the account
  await page.goto("/");
  await page.getByText(/^My armies/).click();
  await page.getByRole("button", { name: "Account settings" }).click();
  await page.getByLabel("Password to confirm").fill(password);
  await page.getByRole("button", { name: "Delete my account" }).click();
  await page.getByRole("button", { name: "Yes, delete my account" }).click();
  await expect(page.getByText("Welcome back")).toBeVisible();

  // The share link is gone with it, and the login no longer works
  await visitor.reload();
  await expect(visitor.getByText("Waaagh Test")).toBeHidden();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("Wrong email or password")).toBeVisible();
  await visitor.close();
});
