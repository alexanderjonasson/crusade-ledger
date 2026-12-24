import { expect, test } from "@playwright/test";

test("build an army and fix what the army check finds", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^Orks, \d+ units$/ }).click();

  const addBoyz = page.getByRole("button", { name: "Add Boyz to army" });
  for (let i = 0; i < 4; i++) await addBoyz.click();
  await expect(page.getByLabel("4 in army")).toBeVisible();

  await page.getByRole("button", { name: /Your army: / }).click();
  await expect(page.getByLabel("Army status: 1 issue")).toBeVisible();
  await expect(page.getByText("Add an HQ unit to lead the army as its Warlord")).toBeVisible();

  // Add a Warlord, and the army is legal
  await page.goBack();
  await page.getByRole("button", { name: "Add Warboss to army" }).click();
  await page.getByRole("button", { name: /Your army: / }).click();
  await expect(page.getByLabel("Army status: Battle-ready")).toBeVisible();

  // 420 pts fits a 500 pt game, until one more unit pushes it over
  await page.getByRole("button", { name: "500 pts" }).click();
  await expect(page.getByLabel("Army status: Battle-ready")).toBeVisible();
  await page.getByRole("button", { name: "Add Boyz to army" }).click(); // a fifth Boyz: 505 pts
  await expect(page.getByLabel("Army status: 1 issue")).toBeVisible();
  await expect(page.getByText("5 pts over the limit")).toBeVisible();

  // The army is kept after a reload, and the start page shows it
  await page.reload();
  await expect(page.getByText("5 pts over the limit")).toBeVisible();
  await page.goto("/");
  await expect(page.getByText(/^Your army: 6 units, 505 \/ 500 pts/)).toBeVisible();
});
