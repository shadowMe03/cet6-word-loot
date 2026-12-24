// Run node build.mjs after editing src. Only dist is served to students.
// Each HTML revision loads a single matching set of definitions and UI.
import { readFileSync, writeFileSync, readdirSync, unlinkSync } from "node:fs";
import { createHash } from "node:crypto";
import { Script } from "node:vm";
const read = path => readFileSync(new URL(path, import.meta.url),"utf8");
const dist = new URL("dist/",import.meta.url);
const check = process.argv.includes("--check");
function write(name, data) {
  if(check) {
    if (read("dist/"+name)!==data) throw new Error("Run node build.mjs to refresh "+name);
  } else writeFileSync(new URL(name,dist),data);
}
let html = read("src/index.html");
const keep=new Set();
for (const ext of ["js","css"]) {
  const files=read("src/"+ext+"-order.txt").trim().split(/\s+/);
  const contents=files.map(file=>read("src/"+file)).join(ext==="js"?"\n;\n":"\n");
  if(ext==="js") new Script(contents);
  const hash = createHash("sha256").update(contents).digest("hex").slice(0,16);
  const file="station-"+hash+"."+ext;
  write(file,contents);
  keep.add(file);
  html=html.replace("{{"+ext+"}}",file);
}
write("index.html",html);
if (!check) for(const name of readdirSync(dist)) {
  if(/^station-[a-f0-9]{16}\.(css|js)$/.test(name)&&!keep.has(name)) unlinkSync(new URL(name,dist));
}
