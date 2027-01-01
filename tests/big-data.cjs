/* eslint-disable @typescript-eslint/no-require-imports -- script Node (CommonJS) */
// Charge un gros jeu de données (1000 ventes…) comme après une restauration, puis ouvre les pages. node tests/big-data.cjs [captures]
const { chromium } = require("playwright")
const shots = process.argv[2]
const N = Number(process.env.N || 1000)
const iso = (d) => { const x = new Date(); x.setDate(x.getDate() - d); return x.toISOString() }
const products = Array.from({ length: 600 }, (_, i) => ({ id: i + 1, name: `Produit ${i + 1}`, sku: `SKU-${i + 1}`, barcode: String(6000000000000 + i), category: "Alimentation", cost_price: 100 + i, selling_price: 150 + i, stock: 20 + (i % 50), min_stock: 5, image: "", images: [], notes: "", tags: [], status: "active" }))
const customers = Array.from({ length: 400 }, (_, i) => ({ id: 5000 + i, name: `Client ${i + 1}`, email: "", phone: `055${String(1000000 + i)}`, address: "", notes: "", points: i * 3, orders: 5, lastPurchase: iso(i % 60).slice(0, 10), spent: 5000 + i * 10 }))
const sales = Array.from({ length: N }, (_, i) => { const p = products[i % 600]; return { id: 100000 + i, items: [{ productId: p.id, name: p.name, price: p.selling_price, quantity: 1 + (i % 4) }, { productId: products[(i * 7) % 600].id, name: products[(i * 7) % 600].name, price: 200, quantity: 1 }], total: p.selling_price * (1 + (i % 4)) + 200, discount: 0, paymentMethod: ["cash", "card", "mobile"][i % 3], date: iso(i % 400), customerId: i % 5 ? 5000 + (i % 400) : undefined } })
if (process.env.NULLS) { // sauvegardes venant d'une autre version : champs vides ou absents
  customers.forEach((c, i) => { if (i % 2) { c.email = null; c.phone = null; c.address = null; delete c.notes } if (i % 3 === 0) { delete c.points; delete c.spent; delete c.orders; c.lastPurchase = null } })
  products.forEach((p, i) => { if (i % 2) { p.barcode = null; p.image = null; delete p.images; delete p.tags; p.category = null } })
  sales.forEach((s, i) => { if (i % 2) { delete s.discount; s.paymentMethod = null } if (i % 7 === 0) s.customerId = 99999999 })
}
const seed = { lastSync: 0, deletedItems: [], nextProductId: 700, inventory: Array.from({ length: 800 }, (_, i) => ({ id: i + 1, productId: 1 + (i % 600), type: i % 2 ? "in" : "out", quantity: 3, reason: "test", date: iso(i % 300) })), employees: [], coupons: [], notifications: [], expenses: [], categories: [{ id: 1, name: "Alimentation", description: "", color: "#22c55e" }], suppliers: [], products, customers, sales,
  settings: { storeName: "Gros Magasin", email: "", phone: "", address: "", currency: "DZD", language: "fr", logo: "", facebook: "", instagram: "", tiktok: "", twitter: "", whatsapp: "", businessType: "retail", onboarded: true, welcomed: true, categoriesChosen: true },
  menuItems: [], tables: [], ecomChannels: [], reorderRules: [], warehouses: [], shipments: [], serialBatches: [], boms: [], pharmaStock: [], pharmaVentes: [], jobs: [], codes: [] }
;(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const page = await ctx.newPage()
  const errs = []; page.on("pageerror", (e) => errs.push(String(e).slice(0, 200))); page.on("console", (m) => m.type() === "error" && errs.push("console: " + m.text().slice(0, 200)))
  await ctx.addInitScript(() => localStorage.setItem("app_current_user", JSON.stringify({ id: "u_local09", username: "local09", role: "proprietaire" })))
  await page.goto("http://localhost:3112/login/"); await page.waitForTimeout(3000)
  await page.evaluate((data) => new Promise((res, rej) => { const r = indexedDB.open("inventra_local", 2); r.onupgradeneeded = () => { const db = r.result; if (!db.objectStoreNames.contains("user_data")) db.createObjectStore("user_data", { keyPath: "user_id" }); if (!db.objectStoreNames.contains("sync_queue")) db.createObjectStore("sync_queue", { keyPath: "id", autoIncrement: true }) }; r.onsuccess = () => { const tx = r.result.transaction("user_data", "readwrite"); tx.objectStore("user_data").put({ user_id: "u_local09", data, updated_at: Date.now() }); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error) } }), seed)
  for (const path of ["pos", "customers", "products", ""]) {
    const t0 = Date.now()
    await page.goto(`http://localhost:3112/${path}${path ? "/" : ""}`, { waitUntil: "load" })
    await page.waitForTimeout(3500)
    const text = (await page.locator("body").innerText()).replace(/\s+/g, " ").slice(0, 160)
    console.log(`/${path} (${Date.now() - t0} ms):`, text)
    if (shots) await page.screenshot({ path: `${shots}/big-${path || "home"}.png` })
  }
  console.log("erreurs:", errs.slice(0, 5))
  await b.close()
})()
