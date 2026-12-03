// Keep the migration self-contained for SQL clients and container initialization.
import { readFile, writeFile } from "node:fs/promises";

const source = new URL("./catalog.json", import.meta.url);
const migration = new URL("./products.sql", import.meta.url);
const catalog = JSON.parse(await readFile(source, "utf8"));
const sql = await readFile(migration, "utf8");
const delimiter = "$catalog$";
const parts = sql.split(delimiter);
const records = JSON.stringify(catalog, null, 2);
if (parts.length !== 3 || records.includes(delimiter)) {
  throw new Error("The SQL seed needs one pair of unique $catalog$ delimiters.");
}
parts[1] = "\n" + records + "\n";
const next = parts.join(delimiter);
if (process.argv.includes("--check")) {
  if (sql !== next) throw new Error("Refresh the catalog with node db/sync-seed.mjs");
} else if (sql !== next) {
  await writeFile(migration, next);
}
