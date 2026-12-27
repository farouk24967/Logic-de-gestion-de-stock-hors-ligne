// Version « ancien Windows » (Windows 7/8/10 avec Electron 22 = Chromium 108).
// Chromium 108 ne connaît pas color-mix() : les couleurs avec transparence (bg-primary/10, border/50…)
// deviendraient pleines. On les remplace par rgba(var(--couleur-rgb), alpha) et on ajoute les canaux --couleur-rgb.
import fs from "node:fs"
import path from "node:path"

const dir = process.argv[2] || "out"
const files = []
const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); f.isDirectory() ? walk(p) : p.endsWith(".css") && files.push(p) } }
walk(dir)

const toRgb = (v) => {
  v = v.trim()
  let m = /^#([0-9a-f]{3})$/i.exec(v)
  if (m) return [...m[1]].map((c) => parseInt(c + c, 16))
  m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(v)
  if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16))
  m = /^rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/i.exec(v)
  if (m) return [m[1], m[2], m[3]].map((x) => Math.round(Number(x)))
  return null
}

let total = 0
for (const file of files) {
  let css = fs.readFileSync(file, "utf8")
  const used = new Set()
  // color-mix(in <espace>, var(--x) 40%, transparent)  ->  rgba(var(--x-rgb), 0.4)
  css = css.replace(/color-mix\(\s*in\s+[a-z0-9 ]+,\s*var\((--[\w-]+)\)\s+([\d.]+)%\s*,\s*transparent\s*\)/gi, (_, name, pct) => {
    used.add(name); total++
    return `rgba(var(${name}-rgb),${+(Number(pct) / 100).toFixed(4)})`
  })
  // Les règles protégées par @supports(color-mix) deviennent actives : le test est toujours vrai
  css = css.replace(/@supports\s*\(color:\s*color-mix\(in lab, red, red\)\)/g, "@supports (color:red)")
  // Canaux --x-rgb à côté de chaque --x défini par une valeur de couleur simple (hex ou rgb)
  css = css.replace(/(--[\w-]+):\s*([^;{}]+)(?=[;}])/g, (all, name, val) => {
    if (!used.has(name) || name.endsWith("-rgb")) return all
    const rgb = toRgb(val)
    return rgb ? `${all};${name}-rgb:${rgb.join(",")}` : all
  })
  fs.writeFileSync(file, css)
}
console.log(`legacy-css : ${files.length} fichier(s), ${total} couleur(s) avec transparence converties`)
