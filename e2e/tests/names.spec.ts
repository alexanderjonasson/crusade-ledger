import { expect, test, type Page } from "@playwright/test";

// Icons are characters from a private-use font range. They must not end up
// in what a screen reader says, and no button or link may be left nameless.
const ICON_GLYPH = /[-]|[\u{F0000}-\u{10FFFF}]/u;

async function expectReadableNames(page: Page) {
  const tree = await page.locator("body").ariaSnapshot();
  const controls = tree.split("\n").filter((line) => /^\s*- (button|link)\b/.test(line));
  expect(controls.length).toBeGreaterThan(0);
  for (const line of controls) {
    expect(line, "a button or link without a name").toMatch(/- (button|link) "/);
    expect(line.match(/- (?:button|link) "([^"]*)"/)?.[1], "an icon glyph in a name").not.toMatch(ICON_GLYPH);
  }
}

test("buttons and links are named by their words, not their icons", async ({ page }) => {
  await page.goto("/");
  const orks = page.getByRole("button", { name: /^Orks, \d+ units$/ });
  await expect(orks).toBeVisible();
  await expect(page.getByRole("textbox", { name: /^Search all \d+ units$/ })).toBeVisible();
  await expectReadableNames(page);

  await orks.click();
  await page.getByRole("button", { name: "Add Boyz to army" }).click();
  await expectReadableNames(page);

  await page.getByRole("button", { name: /Your army: / }).click();
  await expect(page.getByLabel(/^Army status:/)).toBeVisible();
  await expectReadableNames(page);
});
