// Starts the test API (in-memory database) and the web build, like the
// end-to-end tests do, for the scripts that record the README images.
import { spawn, spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const e2eDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const docsDir = path.resolve(e2eDir, "../docs");
export const APP = "http://127.0.0.1:8095";
export const API = "http://127.0.0.1:5055";

function start(command, cwd, env = {}) {
  return spawn(command, { cwd, shell: true, env: { ...process.env, ...env }, stdio: "ignore" });
}

// With shell: true the process is the shell, so on Windows kill() leaves the
// server running underneath it. taskkill /T stops the whole tree.
function stop(child) {
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  } else {
    child.kill();
  }
}

async function waitFor(url) {
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`${url} did not start`);
}

// Runs `work` with both servers up, and stops them afterwards
export async function withServers(work) {
  const servers = [
    start("npm run e2e-server", path.resolve(e2eDir, "../warhammer_api"), { PORT: "5055" }),
    start("npx serve -s .app -l 8095", e2eDir),
  ];
  try {
    await waitFor(`${API}/api/factions`);
    await waitFor(APP);
    return await work();
  } finally {
    for (const server of servers) stop(server);
  }
}
