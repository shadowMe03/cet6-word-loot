import { test } from "node:test";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
test("published JS and CSS filenames match the exact source and index",()=>{
  execFileSync(process.execPath,[fileURLToPath(new URL("../build.mjs",import.meta.url)),"--check"]);
});
