// Takes the screenshots in the README: `npm run screenshots`
//
// Uses the same test API and web build as the end-to-end tests and writes
// factions.png, units.png, unit-details.png and army-builder.png to ../docs.
// Build the app first with `npm run build-app`.
import path from "node:path";
import { chromium } from "@playwright/test";
import { API, APP, docsDir, withServers } from "./servers.mjs";

// A Tyranid army that is legal and fits a 1000 pt game
const ARMY = ["Hive Tyrant", "Termagants", "Termagants", "Termagants", "Hormagaunts", "Hormagaunts", "Carnifexes", "Carnifexes"];

await withServers(async () => {
  const browser = await chromium.launch();
  const open = async (width, height) => {
    // Reduced motion: the cards are shown in place instead of rising in
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2, reducedMotion: "reduce" });
    await page.goto(APP);
    await page.getByText("Crusade Ledger", { exact: true }).waitFor();
    await page.waitForTimeout(1500); // fonts and faction counts
    return page;
  };
  const save = async (page, name) => {
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(docsDir, name) });
    console.log(`Wrote docs/${name}`);
  };

  // Start screen
  let page = await open(1080, 940);
  await save(page, "factions.png");
  await page.close();

  // A faction's units
  page = await open(960, 680);
  await page.getByRole("button", { name: /^Space Marines, \d+ units$/ }).click();
  await page.getByRole("button", { name: /^Add .* to army$/ }).first().waitFor();
  await save(page, "units.png");
  await page.close();

  // One unit, with its store link
  page = await open(480, 690);
  await page.getByRole("button", { name: /^Tyranids, \d+ units$/ }).click();
  await page.getByRole("button", { name: /^Hive Tyrant, / }).click();
  await page.getByText("Add to Army", { exact: true }).filter({ visible: true }).waitFor();
  await save(page, "unit-details.png");
  await page.close();

  // The army builder with the army check
  page = await open(760, 980);
  const units = await (await fetch(`${API}/api/units?faction=Tyranids`)).json();
  const army = ARMY.map((name) => {
    const unit = units.find((u) => u.name === name);
    if (!unit) throw new Error(`No unit called ${name}`);
    return { id: unit._id, name: unit.name, faction: unit.faction, role: unit.role, points: unit.points };
  });
  await page.evaluate(
    (saved) => localStorage.setItem("warhammer-army-builder/army", JSON.stringify(saved)),
    { units: army, pointLimit: 1000 },
  );
  await page.reload();
  await page.getByText(/^Your army: /).click();
  await page.getByLabel("Army status: Battle-ready").waitFor();
  await save(page, "army-builder.png");

  await browser.close();
});
