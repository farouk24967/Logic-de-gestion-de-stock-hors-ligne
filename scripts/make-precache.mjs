// Après « next build » : liste toutes les pages et ressources de « out » pour que le service worker
// puisse les mettre en cache (version web installable utilisable sans Internet).
import { readdirSync, statSync, writeFileSync, existsSync } from "node:fs"
import { join, relative, sep } from "node:path"

const out = "out"
if (!existsSync(out)) process.exit(0)

const files = []
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const f = join(dir, name)
    if (statSync(f).isDirectory()) walk(f)
    else files.push("/" + relative(out, f).split(sep).join("/"))
  }
}
walk(out)

const skip = /(\.map|precache\.json|\/sw\.js|\.txt)$/
const urls = files
  .filter((u) => !skip.test(u) && !/^\/404|_not-found/.test(u))
  .map((u) => (u.endsWith("/index.html") ? u.slice(0, -"index.html".length) : u))

writeFileSync(join(out, "precache.json"), JSON.stringify({ built: Date.now(), urls: [...new Set(urls)] }))
console.log(`precache.json : ${urls.length} fichiers`)
