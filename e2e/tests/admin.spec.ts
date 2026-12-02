import { expect, test } from "@playwright/test";

test("the demo admin sees the statistics and can add and delete a unit", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Log in to save armies").click();
  await page.getByRole("button", { name: "Try as demo admin" }).click();
  await expect(page.getByText("Signed in as")).toBeVisible();

  await page.goto("/");
  await page.getByRole("button", { name: "Admin", exact: true }).click();
  await expect(page.getByText("Manage Units")).toBeVisible();
  await expect(page.getByLabel(/^Users: \d+$/)).toBeVisible();
  await expect(page.getByText("Most picked units")).toBeVisible();

  // Add a unit
  await page.getByRole("button", { name: "New unit" }).click();
  await page.getByLabel("Name", { exact: true }).fill("E2E Grot Tank");
  await page.getByRole("button", { name: "Orks", exact: true }).click();
  await page.getByRole("button", { name: "Heavy Support", exact: true }).click();
  await page.getByLabel("Points").fill("55");
  await page.getByLabel("Keywords").fill("Vehicle, Grot");
  await page.getByRole("button", { name: "Save unit" }).click();
  await expect(page.getByText("Added E2E Grot Tank")).toBeVisible();

  // Everyone can see it through the public API
  const units = await page.request.get("http://127.0.0.1:5055/api/units?faction=Orks");
  expect((await units.json()).map((u: { name: string }) => u.name)).toContain("E2E Grot Tank");

  // Delete it again
  await page.getByLabel("Search units").fill("E2E Grot");
  await page.getByRole("button", { name: "Delete E2E Grot Tank" }).click();
  await page.getByRole("button", { name: "Confirm delete E2E Grot Tank" }).click();
  await expect(page.getByText("Deleted E2E Grot Tank")).toBeVisible();
});

test("a normal user does not get the admin page", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Log in to save armies").click();
  await page.getByRole("button", { name: "Try as demo user" }).click();
  await expect(page.getByText("Signed in as")).toBeVisible();

  await page.goto("/");
  await expect(page.getByText(/^My armies/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Admin", exact: true })).toHaveCount(0);
});
