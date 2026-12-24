import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

test("every page has its own address, also after a reload and with the browser's back button", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^Orks, \d+ units$/ }).click();
  await expect(page).toHaveURL("/units?faction=Orks");
  await page.getByRole("button", { name: "Warboss, HQ, 80 points" }).click();
  await expect(page).toHaveURL(/\/units\/[a-f0-9]{24}$/);
  const unitUrl = page.url();

  const add = page.getByRole("button", { name: /^Add to Army/ });
  await page.reload();
  await expect(add).toBeVisible();
  await expect(page).toHaveTitle("Warboss – Crusade Ledger");
  await add.click();

  await page.goBack();
  await expect(page).toHaveURL("/units?faction=Orks");
  await page.getByRole("button", { name: /Your army: / }).click();
  await expect(page).toHaveURL("/army");
  await page.reload();
  await expect(page.getByLabel(/^Army status/)).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("button", { name: "Boyz, Battleline, 85 points" })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("button", { name: /^Orks, \d+ units$/ })).toBeVisible();

  // Opened straight from a link, the app's own Back leads to the start page
  await page.goto(unitUrl);
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("button", { name: /^Orks, \d+ units$/ })).toBeVisible();
});

test("a link to a unit that is gone says so", async ({ page }) => {
  await page.goto("/units/000000000000000000000000?unit=x");
  await expect(page.getByText("This unit is not in the list any more.")).toBeVisible();
});

test("a logged-in admin can reload the admin page", async ({ page }) => {
  await page.goto("/account");
  await page.getByRole("button", { name: "Try as demo admin" }).click();
  await expect(page.getByText("Signed in as")).toBeVisible();
  await page.goto("/admin");
  await expect(page.getByText("Manage Units")).toBeVisible();
});

// The test server answers every address with the app. Vercel only does it for these.
test("Vercel serves the app on every address", () => {
  const file = path.resolve(__dirname, "../../warhammer-reactnative/vercel.json");
  const { rewrites } = JSON.parse(fs.readFileSync(file, "utf8")) as { rewrites: { source: string }[] };
  for (const address of ["/units", "/units/abc", "/army", "/account", "/admin", "/shared/abc"]) {
    expect(rewrites.some(({ source }) => new RegExp(`^${source}$`).test(address)), address).toBe(true);
  }
});
