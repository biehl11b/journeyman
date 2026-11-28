// Builds www/ for the phone app from the TradeStart page (src/app.html, made by `python3 src/build.py --native`).
// Copyright (c) 2026 Coastline Code LLC.
import fs from "fs"; import path from "path"; import { fileURLToPath } from "url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const www = path.join(root, "www");
fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(path.join(www, "vendor/fonts"), { recursive: true });
fs.copyFileSync(path.join(root, "src/app.html"), path.join(www, "index.html"));
const core = ["dist/capacitor.js", "dist/capacitor.min.js"].map(f => path.join(root, "node_modules/@capacitor/core", f)).find(f => fs.existsSync(f));
if (!core) throw new Error("Capacitor core script not found");
fs.copyFileSync(core, path.join(www, "vendor/capacitor.js"));
// Fonts go inside the app (no requests to Google from the phone). If the download fails, the app uses the phone's fonts.
const FONTS = "https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700&family=Barlow+Condensed:wght@600;700&family=IBM+Plex+Mono:wght@500&display=swap";
let css = "";
try {
  css = await (await fetch(FONTS, { headers: { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15" } })).text();
  const urls = [...new Set([...css.matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]))];
  let i = 0;
  for (const u of urls) {
    const name = "f" + (i++) + ".woff2";
    const buf = Buffer.from(await (await fetch(u)).arrayBuffer());
    fs.writeFileSync(path.join(www, "vendor/fonts", name), buf);
    css = css.split(u).join(name);
  }
  console.log("fonts bundled:", urls.length);
} catch (e) { console.log("FONT DOWNLOAD FAILED, using phone fonts:", e.message); css = ""; }
fs.writeFileSync(path.join(www, "vendor/fonts/fonts.css"), css);
console.log("www ready:", fs.readdirSync(www), fs.readdirSync(path.join(www, "vendor/fonts")).length, "font files");
