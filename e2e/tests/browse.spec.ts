import { expect, test } from "@playwright/test";

test("browse from the factions to a unit", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Crusade Ledger", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: /^Orks, \d+ units$/ }).click();
  await expect(page.getByRole("button", { name: "Boyz, Battleline, 85 points" })).toBeVisible();

  // Search narrows the list
  await page.getByLabel("Search units").fill("warboss");
  await expect(page.getByRole("button", { name: "Boyz, Battleline, 85 points" })).toBeHidden();

  await page.getByRole("button", { name: "Warboss, HQ, 80 points" }).click();
  // Earlier screens stay in the page (hidden), so only look at visible text
  await expect(page.getByText("Add to Army", { exact: true }).filter({ visible: true })).toBeVisible();
});
