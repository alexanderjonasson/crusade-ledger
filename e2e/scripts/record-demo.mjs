// Records the demo GIF in the README: `npm run record-demo`
//
// Starts the same test API and web build as the end-to-end tests, clicks
// through the app on a phone-sized screen and writes ../docs/demo.gif.
// Build the app first with `npm run build-app`.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import gifenc from "gifenc";
import pngjs from "pngjs";
import { APP, docsDir, withServers } from "./servers.mjs";

const { GIFEncoder, quantize, applyPalette } = gifenc;
const { PNG } = pngjs;
const output = path.join(docsDir, "demo.gif");

const frames = [];
let page;

// One frame of the screen, shown for `ms` milliseconds
async function snap(ms) {
  await page.waitForTimeout(250); // let animations settle
  const png = await page.screenshot();
  frames.push({ png, ms });
  // FRAMES_DIR=some/folder also saves each frame as a PNG, to check them
  if (process.env.FRAMES_DIR) {
    fs.mkdirSync(process.env.FRAMES_DIR, { recursive: true });
    fs.writeFileSync(path.join(process.env.FRAMES_DIR, `frame-${String(frames.length).padStart(2, "0")}.png`), png);
  }
}

await withServers(async () => {
  const browser = await chromium.launch();
  page = await browser.newPage({ viewport: { width: 390, height: 760 } });

  await page.goto(APP);
  await page.getByText("Crusade Ledger", { exact: true }).waitFor();
  await page.waitForTimeout(1500); // fonts and faction counts
  await snap(2200);

  await page.mouse.wheel(0, 520);
  await snap(1400);

  await page.getByRole("button", { name: /^Orks, \d+ units$/ }).click();
  await page.getByRole("button", { name: "Add Boyz to army" }).waitFor();
  await snap(1400);

  for (let i = 0; i < 3; i++) {
    await page.getByRole("button", { name: "Add Boyz to army" }).click();
    await snap(i < 2 ? 450 : 1100);
  }

  // The army check: no Warlord yet
  await page.getByRole("button", { name: /Your army: / }).click();
  await page.getByLabel("Army status: 1 issue").waitFor();
  await snap(2600);

  // Add a Warlord and the army is battle-ready
  await page.goBack();
  await page.getByRole("button", { name: "Add Warboss to army" }).click();
  await snap(900);
  await page.getByRole("button", { name: /Your army: / }).click();
  await page.getByLabel("Army status: Battle-ready").waitFor();
  await snap(1200);
  await page.getByRole("button", { name: "500 pts" }).click();
  await snap(2800);

  await browser.close();

  // Encode the frames as a GIF, each frame with its own colour palette
  const first = PNG.sync.read(frames[0].png);
  const gif = GIFEncoder();
  for (const frame of frames) {
    const { data, width, height } = PNG.sync.read(frame.png);
    const palette = quantize(data, 256);
    gif.writeFrame(applyPalette(data, palette), width, height, { palette, delay: frame.ms });
  }
  gif.finish();
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, gif.bytes());
  console.log(`Wrote ${output} (${first.width}x${first.height}, ${frames.length} frames)`);
});
