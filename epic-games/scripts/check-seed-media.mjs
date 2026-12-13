import { access, readFile } from "node:fs/promises";

const urls = new Set();
for (const name of ["catalog.json", "categories.json"]) {
  const location = new URL(`../../epic-games-backend/src/EpicGames.API/SeedData/${name}`, import.meta.url);
  const source = await readFile(location, "utf8");
  for (const match of source.matchAll(/"((?:\/images\/)[^"]+)"/g)) urls.add(match[1]);
}
const missing = [];
for (const path of urls) {
  try {
    await access(new URL(`../public${path}`, import.meta.url));
  } catch {
    missing.push(path);
  }
}
if (missing.length) throw new Error(`Missing media: ${missing.join(", ")}`);
console.log(`Checked ${urls.size} seed image paths.`);
