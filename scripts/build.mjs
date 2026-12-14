// Copies the web app into www/ (the folder Capacitor and GitHub Pages serve).
import { cpSync, rmSync, mkdirSync } from "node:fs";
rmSync("www", { recursive: true, force: true });
mkdirSync("www", { recursive: true });
for (const f of ["index.html", "manifest.webmanifest", "sw.js", "css", "js", "data", "fonts", "icons"]) cpSync(f, `www/${f}`, { recursive: true });
console.log("www/ ready");
