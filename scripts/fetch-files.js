// Run once, before the old site is switched off: copies the PDFs the pages link to
// into static/ at the same addresses, so existing links to them keep working.
import { readdir, readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
const dir = new URL("../content/pages/", import.meta.url);
const paths = new Set();
for (const f of await readdir(dir))
  for (const m of (await readFile(new URL(f, dir), "utf8")).matchAll(/\/wp-content\/uploads\/[^)\s"]+/g)) paths.add(m[0]);
for (const p of paths) {
  const res = await fetch("https://www.wppachicago.org" + p);
  if (!res.ok || !res.headers.get("content-type")?.includes("pdf")) {
    console.error("FAILED", res.status, p);
    process.exitCode = 1;
    continue;
  }
  await mkdir(dirname("static" + p), { recursive: true });
  await writeFile("static" + p, Buffer.from(await res.arrayBuffer()));
  console.log("saved", p);
}
