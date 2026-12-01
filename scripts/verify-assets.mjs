import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const htmlPath = resolve("Index.html");
if (!existsSync(htmlPath)) {
  console.error("Missing Index.html at repository root.");
  process.exit(1);
}

const html = readFileSync(htmlPath, "utf8");
const references = [...html.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)]
  .map((match) => match[1])
  .filter((value) => !/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(value));

const missing = references.filter((reference) => {
  const localPath = reference.split(/[?#]/, 1)[0];
  return localPath && !existsSync(resolve(localPath));
});

if (missing.length > 0) {
  console.error("Missing local assets (paths are case-sensitive in CI):");
  for (const path of missing) console.error(` - ${path}`);
  process.exit(1);
}

console.log(`Verified ${references.length} local HTML asset reference(s).`);
