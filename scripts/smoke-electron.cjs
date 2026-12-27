// Test de fumée : lance l'application dans Electron (version « ancien Windows ») et vérifie qu'elle s'affiche sans erreur.
const { app, BrowserWindow } = require("electron")
const http = require("http")
const fs = require("fs")
const path = require("path")

const dir = path.resolve(process.argv[process.argv.length - 1])
const types = { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".txt": "text/plain" }
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0])
  let f = path.join(dir, p)
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html")
  else if (!fs.existsSync(f) && !path.extname(f)) f = fs.existsSync(f + ".html") ? f + ".html" : path.join(dir, "index.html")
  fs.readFile(f, (e, d) => {
    if (e) { res.writeHead(404); return res.end() }
    res.writeHead(200, { "Content-Type": types[path.extname(f)] || "application/octet-stream" }); res.end(d)
  })
})

app.disableHardwareAcceleration()
app.whenReady().then(() => server.listen(18999, "127.0.0.1", async () => {
  const win = new BrowserWindow({ width: 1280, height: 800, show: false })
  const errors = []
  win.webContents.on("console-message", (_e, level, msg) => { if (level >= 3) errors.push(msg) })
  win.webContents.on("render-process-gone", () => errors.push("render-process-gone"))
  await win.loadURL("http://127.0.0.1:18999/login/")
  await new Promise((r) => setTimeout(r, 6000))
  const info = await win.webContents.executeJavaScript(`({
    chrome: navigator.userAgent.match(/Chrome\\/[\\d.]+/)[0],
    text: document.body.innerText.slice(0, 200),
    bg: getComputedStyle(document.body).backgroundColor,
    btn: (() => { const b = document.querySelector("button[type=submit], button"); return b ? getComputedStyle(b).backgroundColor : "" })()
  })`)
  const img = await win.webContents.capturePage()
  fs.writeFileSync("smoke.png", img.toPNG())
  console.log(JSON.stringify(info), "erreurs:", errors.length)
  errors.slice(0, 5).forEach((e) => console.log(" -", e.slice(0, 200)))
  const blank = !info.text.trim()
  process.exit(errors.length > 0 || blank ? 1 : 0)
}))
