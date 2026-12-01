// استبدال الدومين المؤقت بدومينك الحقيقي
//
// الاستخدام:
//   node set-domain.mjs https://example.com
//
// يُحدّث canonical و og:url و hreflang و sitemap.xml و robots.txt
// في كل صفحات الموقع داخل هذا المجلد.

import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PLACEHOLDER = "https://savevid.example.com";
const arg = (process.argv[2] || "").trim().replace(/\/+$/, "");

if (!/^https?:\/\/[^/\s]+$/i.test(arg)) {
  console.error("Usage: node set-domain.mjs https://example.com");
  process.exit(1);
}

const ROOT = path.dirname(fileURLToPath(import.meta.url));

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === ".tmp") continue;
      yield* walk(full);
    } else if (/\.(html|xml|txt)$/i.test(entry.name)) {
      yield full;
    }
  }
}

let changed = 0;
let visited = 0;

for await (const file of walk(ROOT)) {
  visited++;
  const before = await readFile(file, "utf8");
  if (!before.includes(PLACEHOLDER)) continue;
  await writeFile(file, before.split(PLACEHOLDER).join(arg), "utf8");
  changed++;
  console.log("updated:", path.relative(ROOT, file));
}

console.log(`\n✔ ${changed} / ${visited} ملفاً استُبدل فيها الدومين بـ ${arg}`);
if (changed === 0) console.log("(ربما سبق استبداله، أو أن الملفات لا تحتوي الدومين المؤقت)");
