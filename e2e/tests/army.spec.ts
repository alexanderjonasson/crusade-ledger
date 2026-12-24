import { expect, test } from "@playwright/test";

test("build an army and fix what the army check finds", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^Orks, \d+ units$/ }).click();

  const addBoyz = page.getByRole("button", { name: "Add Boyz to army" });
  for (let i = 0; i < 4; i++) await addBoyz.click();
  await expect(page.getByText("×4 in army")).toBeVisible();

  await page.getByText("Go to Army Builder").click();
  await expect(page.getByLabel("Army status: 1 issue")).toBeVisible();
  await expect(page.getByText("Add an HQ unit to lead the army as its Warlord")).toBeVisible();

  // Add a Warlord, and the army is legal
  await page.goBack();
  await page.getByRole("button", { name: "Add Warboss to army" }).click();
  await page.getByText("Go to Army Builder").click();
  await expect(page.getByLabel("Army status: Battle-ready")).toBeVisible();

  // 420 pts fits a 500 pt game, until one more unit pushes it over
  await page.getByText("500 pts", { exact: true }).click();
  await expect(page.getByLabel("Army status: Battle-ready")).toBeVisible();
  await page.getByRole("button", { name: "Add one Boyz" }).click(); // a fifth Boyz: 505 pts
  await expect(page.getByLabel("Army status: 1 issue")).toBeVisible();
  await expect(page.getByText("5 pts over the limit")).toBeVisible();

  // The army is kept after a reload, and the start page shows it
  await page.reload();
  await expect(page.getByText("5 pts over the limit")).toBeVisible();
  await page.goto("/");
  await expect(page.getByText(/^Your army: 6 units, 505 \/ 500 pts/)).toBeVisible();
});
