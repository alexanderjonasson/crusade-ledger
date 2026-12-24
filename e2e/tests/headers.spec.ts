import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const LIVE_API = "https://warhammer-army-builder-api.vercel.app";
const vercel = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "../../warhammer-reactnative/vercel.json"), "utf8"),
) as { headers: { headers: { key: string; value: string }[] }[] };

// Vercel adds the headers, and the test server doesn't, so a rule that blocks the app's
// own fonts or API would only show on the live site. Here the page gets the same ones.
test("the app works with the security headers Vercel sends", async ({ page }) => {
  const headers = Object.fromEntries(vercel.headers[0].headers.map(({ key, value }) => [key, value]));
  expect(headers["Content-Security-Policy"]).toContain(LIVE_API);
  headers["Content-Security-Policy"] = headers["Content-Security-Policy"].replace(LIVE_API, "http://127.0.0.1:5055");
  await page.route("http://127.0.0.1:8095/**", async (route) => {
    if (route.request().resourceType() !== "document") return route.continue();
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), ...headers } });
  });

  const blocked: string[] = [];
  page.on("console", (message) => {
    if (message.text().includes("Content Security Policy")) blocked.push(message.text());
  });

  // Browse, build an army, log in and open the admin page
  await page.goto("/");
  await page.getByRole("button", { name: /^Orks, \d+ units$/ }).click();
  await page.getByRole("button", { name: "Add Warboss to army" }).click();
  await page.getByText("Go to Army Builder").click();
  await expect(page.getByLabel(/^Army status/)).toBeVisible();
  await page.goto("/");
  await page.getByText("Log in to save armies").click();
  await page.getByRole("button", { name: "Try as demo admin" }).click();
  await expect(page.getByText("Signed in as")).toBeVisible();
  await page.goto("/");
  await page.getByRole("link", { name: "Admin", exact: true }).click();
  await expect(page.getByText("Most picked units")).toBeVisible();
  expect(await page.evaluate(() => document.fonts.check('16px "Cinzel_900Black"'))).toBe(true);
  expect(blocked).toEqual([]);

  // The policy really is on: a script from the page itself is refused
  await page.evaluate(() => {
    const script = document.createElement("script");
    script.textContent = "document.title = 'inline script ran'";
    document.body.append(script);
  });
  await expect.poll(() => blocked.length).toBe(1);
  await expect(page).not.toHaveTitle("inline script ran");
});
