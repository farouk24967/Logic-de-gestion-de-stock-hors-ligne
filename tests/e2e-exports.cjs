/* eslint-disable @typescript-eslint/no-require-imports -- script Node (CommonJS) */
// E2E : tableau de bord, clients/fidélité, historiques, quota. node tests/e2e-fidelite.cjs [dossier-captures]
const { chromium } = require("playwright")
const assert = require("node:assert/strict")
const shots = process.argv[2]
const iso = (daysAgo, h = 10) => { const d = new Date(); d.setDate(d.getDate() - daysAgo); d.setHours(h, 5, 0, 0); return d.toISOString() }
const product = (id, name, cost, price, stock, extra = {}) => ({ id, name, sku: `SKU-${id}`, barcode: `600000000000${id}`, category: "Alimentation", cost_price: cost, selling_price: price, stock, min_stock: 5, image: "", images: [], notes: "", tags: [], status: "active", ...extra })
const seed = {
  lastSync: 0, deletedItems: [], nextProductId: 10, inventory: [], employees: [], coupons: [], notifications: [], expenses: [{ id: 1, description: "Loyer", amount: 30000, category: "Loyer", date: iso(3) }],
  categories: [{ id: 1, name: "Alimentation", description: "", color: "#22c55e" }],
  suppliers: [{ id: 1, name: "Grossiste Alger", contact: "", email: "", phone: "", address: "", notes: "" }],
  products: [
    product(1, "Café moulu 250 g", 400, 650, 30, { purchases: [{ id: 1, date: iso(20), qty: 30, unitCost: 400, supplierId: 1, note: "Stock initial" }] }),
    product(2, "Huile d'olive 1 L", 900, 1300, 3), product(3, "Sucre 1 kg", 90, 130, 0), product(4, "Lait UHT 1 L", 70, 110, 60),
  ],
  customers: [{ id: 111, name: "Amel Benali", email: "", phone: "0555123456", address: "", notes: "", points: 620, orders: 3, lastPurchase: iso(1).slice(0, 10), spent: 62000, cardNo: "12345678", since: iso(200) }],
  sales: [0, 0, 1, 1, 2, 3, 4, 5, 6, 8, 20].map((d, i) => ({ id: 1000 + i, items: [{ productId: 1 + (i % 4), name: ["Café moulu 250 g", "Huile d'olive 1 L", "Sucre 1 kg", "Lait UHT 1 L"][i % 4], price: [650, 1300, 130, 110][i % 4], quantity: 2 + (i % 3) }], total: [650, 1300, 130, 110][i % 4] * (2 + (i % 3)), discount: 0, paymentMethod: i % 2 ? "cash" : "card", date: iso(d, 9 + (i % 8)), customerId: i % 3 === 0 ? 111 : undefined })),
  settings: { storeName: "Boutique Amel", email: "", phone: "", address: "", currency: "DZD", language: "fr", logo: "", facebook: "", instagram: "", tiktok: "", twitter: "", whatsapp: "", businessType: "retail", onboarded: true, welcomed: true, categoriesChosen: true },
  menuItems: [], tables: [], ecomChannels: [], reorderRules: [], warehouses: [], shipments: [], serialBatches: [], boms: [], pharmaStock: [], pharmaVentes: [], jobs: [], codes: [],
}
;(async () => {
  const b = await chromium.launch()
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true })
  const page = await ctx.newPage()
  const errors = []
  page.on("pageerror", (e) => errors.push(String(e)))
  await ctx.addInitScript(() => { localStorage.setItem("app_current_user", JSON.stringify({ id: "u_local09", username: "local09", role: "proprietaire" })) })
  await ctx.route(/openfoodfacts|openbeautyfacts|openproductsfacts|openpetfoodfacts|openlibrary|googleapis|upcitemdb/, (r) => r.fulfill({ status: 404, json: { status: 0 } }))
  await page.goto("http://localhost:3112/login/")
  await page.evaluate((data) => new Promise((res, rej) => {
    const r = indexedDB.open("inventra_local", 2)
    r.onupgradeneeded = () => { const db = r.result; if (!db.objectStoreNames.contains("user_data")) db.createObjectStore("user_data", { keyPath: "user_id" }); if (!db.objectStoreNames.contains("sync_queue")) db.createObjectStore("sync_queue", { keyPath: "id", autoIncrement: true }) }
    r.onsuccess = () => { const tx = r.result.transaction("user_data", "readwrite"); tx.objectStore("user_data").put({ user_id: "u_local09", data, updated_at: Date.now() }); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error) }
  }), seed)
  const snap = async (n) => { if (shots) await page.screenshot({ path: `${shots}/${n}.png`, fullPage: true }) }

  // Menus : un grand menu ouvert reste ouvert après navigation, et ne se ferme que par clic
  await page.goto("http://localhost:3112/")
  await page.getByRole("button", { name: /Vue d'ensemble/i }).first().waitFor()
  const catalogue = page.getByRole("button", { name: /Catalogue/i }).first()
  if ((await catalogue.getAttribute("aria-expanded")) !== "true") await catalogue.click()
  await page.getByRole("link", { name: "Produits" }).first().click()
  await page.waitForURL(/products/)
  await page.getByRole("link", { name: "Clients" }).first().waitFor({ timeout: 3000 }).catch(() => {})
  assert.equal(await page.getByRole("button", { name: /Catalogue/i }).first().getAttribute("aria-expanded"), "true", "Catalogue doit rester ouvert")
  await page.getByRole("button", { name: /CRM/i }).first().click()
  await page.getByRole("link", { name: "Clients" }).first().click()
  await page.waitForURL(/customers/)
  assert.equal(await page.getByRole("button", { name: /Catalogue/i }).first().getAttribute("aria-expanded"), "true", "Catalogue reste ouvert en changeant de page")
  await page.getByRole("button", { name: /Catalogue/i }).first().click()
  assert.equal(await page.getByRole("button", { name: /Catalogue/i }).first().getAttribute("aria-expanded"), "false")
  await snap("menus")

  // Exports : Excel, PDF, CSV
  const dl = async (fmt, ext) => {
    const [d] = await Promise.all([page.waitForEvent("download"), (async () => { await page.getByRole("button", { name: "Exporter" }).first().click(); await page.getByRole("menuitem", { name: fmt }).click() })()])
    assert.ok(d.suggestedFilename().endsWith(ext), d.suggestedFilename())
    const path = await d.path(); const size = require("node:fs").statSync(path).size
    assert.ok(size > (ext === ".csv" ? 50 : 500), `${fmt} trop petit: ${size}`)
    const head = require("node:fs").readFileSync(path).subarray(0, 4).toString("latin1")
    return { name: d.suggestedFilename(), size, head }
  }
  const x = await dl("Excel", ".xlsx"); assert.equal(x.head.slice(0, 2), "PK")
  const p = await dl("PDF", ".pdf"); assert.equal(p.head, "%PDF")
  await dl("CSV", ".csv")
  console.log("exports:", x.name, x.size, p.name, p.size)

  // Carte de fidélité : téléchargement PNG
  await page.getByRole("button", { name: "Carte de fidélité" }).first().click()
  await page.getByTestId("loyalty-canvas").waitFor(); await page.waitForTimeout(500)
  const [png] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Télécharger/ }).click()])
  const buf = require("node:fs").readFileSync(await png.path())
  assert.equal(buf.subarray(1, 4).toString(), "PNG")
  console.log("carte PNG:", png.suggestedFilename(), buf.length)
  assert.deepEqual(errors, [])
  console.log("E2E exports/menus OK")
  await b.close()
})().catch((e) => { console.error("ECHEC", e); process.exit(1) })
