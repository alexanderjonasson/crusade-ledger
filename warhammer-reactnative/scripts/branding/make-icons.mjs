// Renders the app's emblem (crossed swords in a gold ring) to PNG files
// with headless Chrome. Usage: node make-icons.mjs <chrome.exe> <outDir>
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const [chrome, outDir] = process.argv.slice(2);
const work = fs.mkdtempSync(path.join(os.tmpdir(), "wh-icons-"));

// The emblem on a 512 x 512 canvas. `mono` draws it in plain white.
function emblem({ mono = false, scale = 1 } = {}) {
  const fill = mono ? "#ffffff" : "url(#gold)";
  const sword = `
    <polygon points="256,92 272,128 272,322 240,322 240,128" fill="${fill}"/>
    <rect x="202" y="322" width="108" height="20" rx="7" fill="${fill}"/>
    <rect x="247" y="342" width="18" height="50" rx="4" fill="${fill}"/>
    <circle cx="256" cy="404" r="15" fill="${fill}"/>`;
  return `
    <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
      <circle cx="256" cy="256" r="200" fill="none" stroke="${fill}" stroke-width="16"/>
      <circle cx="256" cy="256" r="176" fill="none" stroke="${fill}" stroke-width="3" opacity="0.5"/>
      <g transform="rotate(45 256 256)">${sword}</g>
      <g transform="rotate(-45 256 256)">${sword}</g>
    </g>`;
}

const defs = `
  <defs>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f6e7b8"/>
      <stop offset="0.5" stop-color="#d4af37"/>
      <stop offset="1" stop-color="#9c7a1c"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0.45" r="0.6">
      <stop offset="0" stop-color="#d4af37" stop-opacity="0.28"/>
      <stop offset="1" stop-color="#d4af37" stop-opacity="0"/>
    </radialGradient>
  </defs>`;

const background = `<rect width="512" height="512" fill="#0f1012"/><rect width="512" height="512" fill="url(#glow)"/>`;

const icons = {
  // Full app icon: dark square, glow and emblem
  "icon.png": { size: 1024, svg: background + emblem({ scale: 0.82 }) },
  // Android adaptive icon: emblem inside the 66% safe zone on transparent
  "android-icon-foreground.png": { size: 512, svg: emblem({ scale: 0.6 }) },
  "android-icon-background.png": { size: 512, svg: background },
  "android-icon-monochrome.png": { size: 432, svg: emblem({ mono: true, scale: 0.6 }) },
  // Splash: emblem on transparent, shown on the dark splash colour
  "splash-icon.png": { size: 1024, svg: emblem({ scale: 0.9 }) },
  // Icon for "Add to home screen" on iPhone
  "apple-touch-icon.png": { size: 180, svg: background + emblem({ scale: 0.82 }) },
  // Browser tab icon: same as the app icon, small
  "favicon.png": { size: 196, svg: background + emblem({ scale: 0.92 }) },
};

for (const [name, { size, svg }] of Object.entries(icons)) {
  const html = `<!doctype html><html><body style="margin:0;background:transparent">
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">${defs}${svg}</svg>
    </body></html>`;
  const file = path.join(work, name + ".html");
  fs.writeFileSync(file, html);
  execFileSync(chrome, [
    "--headless=new", "--disable-gpu", "--hide-scrollbars",
    "--default-background-color=00000000",
    `--window-size=${size},${size}`,
    `--screenshot=${path.join(outDir, name)}`,
    "file:///" + file.replace(/\\/g, "/"),
  ], { stdio: "ignore" });
  console.log("rendered", name, size + "px");
}
fs.rmSync(work, { recursive: true, force: true });
