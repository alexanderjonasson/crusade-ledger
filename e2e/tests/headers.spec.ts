import { expect, test } from "@playwright/test";

// Every test here runs with the headers from vercel.json (see playwright.config.ts).
// This one fails if they block something the app needs, or stop blocking what they should.
test("the security headers let the app work and stop scripts from elsewhere", async ({ page }) => {
  const blocked: string[] = [];
  page.on("console", (message) => {
    if (message.text().includes("Content Security Policy")) blocked.push(message.text());
  });

  const response = await page.goto("/");
  expect(response!.headers()).toMatchObject({
    "content-security-policy": expect.stringContaining("frame-ancestors 'none'"),
    "x-frame-options": "DENY",
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
  });

  await page.getByRole("button", { name: /^Orks, \d+ units$/ }).click();
  await expect(page.getByRole("button", { name: "Add Warboss to army" })).toBeVisible();
  expect(await page.evaluate(() => document.fonts.check('16px "Cinzel_900Black"'))).toBe(true);
  expect(blocked).toEqual([]);

  await page.evaluate(() => {
    const script = document.createElement("script");
    script.textContent = "document.title = 'inline script ran'";
    document.body.append(script);
  });
  await expect.poll(() => blocked.length).toBe(1);
  await expect(page).not.toHaveTitle("inline script ran");
});
