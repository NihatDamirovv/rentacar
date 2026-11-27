#!/usr/bin/env node
/* Production start — locates the standalone server.js whether Next.js
   emitted it at .next/standalone/server.js (normal case) or nested at
   .next/standalone/<project-relpath>/server.js (happens when the project
   sits inside a parent folder that has its own JS lockfile — Next's
   workspace-root detection). Works with both `bun` and `node`.

   Usage:  bun start-server.js   |   node start-server.js
   Env:    PORT (default 3000)
*/
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const root = path.join(process.cwd(), ".next", "standalone");
const proj = path.basename(process.cwd());

if (!fs.existsSync(root)) {
  console.error("No .next/standalone found — run `bun run build` first.");
  process.exit(1);
}

let target = null;
(function walk(d, depth) {
  if (target || depth < 0) return;
  const direct = path.join(d, "server.js");
  if (fs.existsSync(direct) && (d === root || path.basename(d) === proj)) {
    target = direct;
    return;
  }
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (target) return;
    if (e.isDirectory() && e.name !== "node_modules" && e.name !== ".next") {
      walk(path.join(d, e.name), depth - 1);
    }
  }
})(root, 5);

if (!target) {
  console.error(
    "server.js not found under .next/standalone — run `bun run build` first.",
  );
  process.exit(1);
}

/* Next `output: standalone` does NOT copy public/ or .next/static/ into
   .next/standalone — a fresh `next build` therefore breaks every static
   asset (icons, manifests, sw.js, chunk files). Copy them in on every
   boot so the server is always self-consistent (cp -u keeps it cheap). */
(function syncStatic() {
  const projRoot = process.cwd();
  const targetRoot = path.dirname(target);
  const cp = (from, to) => {
    if (!fs.existsSync(from)) return;
    fs.cpSync(from, to, { recursive: true, force: true });
  };
  cp(path.join(projRoot, "public"), path.join(targetRoot, "public"));
  cp(
    path.join(projRoot, ".next", "static"),
    path.join(targetRoot, ".next", "static"),
  );
})();

const port = process.env.PORT || 3000;
const child = spawn(process.execPath, [target], {
  stdio: "inherit",
  env: { ...process.env, PORT: String(port), NODE_ENV: "production" },
});
child.on("exit", (code) => process.exit(code ?? 0));
