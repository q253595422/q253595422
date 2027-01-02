import { access, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const html = await readFile(resolve(root, "docs/index.html"), "utf8");
const readme = await readFile(resolve(root, "README.md"), "utf8");
const failures = [];

const htmlRefs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
  .map((match) => match[1])
  .filter((ref) => !/^(?:https?:|data:|#|mailto:)/.test(ref));

for (const ref of new Set(htmlRefs)) {
  const target = resolve(root, "docs", ref.split("#")[0]);
  try {
    await access(target);
  } catch {
    failures.push(`docs/index.html -> missing ${ref}`);
  }
}

const readmeRefs = [...readme.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)]
  .map((match) => match[1])
  .filter((ref) => !ref.startsWith("#"));

for (const ref of new Set(readmeRefs)) {
  const target = resolve(root, ref);
  try {
    await access(target);
  } catch {
    failures.push(`README.md -> missing ${ref}`);
  }
}

for (const id of ["heroCanvas", "orreryCanvas", "pulseCanvas", "promptControls", "promptDNA"]) {
  if (!html.includes(`id="${id}"`)) failures.push(`docs/index.html -> missing #${id}`);
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else {
  console.log(
    `site-check: ${new Set(htmlRefs).size} local site refs, ${new Set(readmeRefs).size} README refs, all present`,
  );
}
