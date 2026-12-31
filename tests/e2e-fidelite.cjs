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
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } })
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

  // Tableau de bord
  await page.goto("http://localhost:3112/")
  await page.getByText("Bonjour, Boutique Amel").waitFor()
  await page.getByText("Ventes du jour").waitFor()
  await snap("dashboard-desktop")
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(400); await snap("dashboard-mobile")
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, "pas de défilement horizontal sur mobile")
  await page.setViewportSize({ width: 1280, height: 900 })

  // Clients : liste, historique, carte, création
  await page.goto("http://localhost:3112/customers/")
  await page.getByText("Amel Benali").first().waitFor()
  await page.getByRole("button", { name: "Historique" }).first().click()
  await page.getByText("Historique des achats (4)").waitFor()
  await snap("client-historique")
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Carte de fidélité" }).first().click()
  await page.getByTestId("loyalty-canvas").waitFor(); await page.waitForTimeout(500)
  await snap("carte-fidelite")
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Nouveau client" }).click()
  await page.getByPlaceholder("Prénom et nom").fill("Karim Haddad")
  await page.getByPlaceholder("05 55 12 34 56").fill("0555123456")
  await page.getByRole("button", { name: "Créer le client et sa carte" }).click()
  await page.getByText("existe déjà").waitFor() // doublon de téléphone refusé
  await page.getByPlaceholder("05 55 12 34 56").fill("0661000111")
  await snap("formulaire-client")
  await page.getByRole("button", { name: "Créer le client et sa carte" }).click()
  await page.getByText("Carte de fidélité de Karim Haddad").waitFor()
  assert.match(await page.locator("body").innerText(), /Bienvenue dans la famille Boutique Amel/)
  await page.keyboard.press("Escape")
  await page.getByText("Karim Haddad").first().waitFor()

  // Journal des ventes (base de données) + historique d'achat d'un produit
  await page.goto("http://localhost:3112/database/")
  await page.getByText("Journal détaillé des ventes").waitFor()
  await page.getByLabel("Rechercher dans les ventes").fill("Café")
  await page.waitForTimeout(300); await snap("journal-ventes")
  await page.goto("http://localhost:3112/products/")
  await page.getByText("Café moulu 250 g").first().click({ trial: true }).catch(() => {})

  // Quota : 10 recherches externes, la 11e est refusée
  await page.evaluate(() => { const w = (() => { const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}` })(); localStorage.setItem("inventra_scan_quota_u_local09", JSON.stringify({ week: w, used: 9 })) })
  await page.getByRole("button", { name: "Scanner et reconnaître le produit" }).click()
  assert.match(await page.getByTestId("quota-line").innerText(), /1 \/ 10/)
  await page.getByLabel("Code-barres").fill("4006381333931"); await page.getByRole("button", { name: "Chercher" }).click()
  await page.getByTestId("result-notfound").waitFor() // la 10e consomme le dernier crédit
  await page.getByRole("button", { name: "Scanner un autre" }).click()
  await page.getByLabel("Code-barres").fill("4006381333948"); await page.getByRole("button", { name: "Chercher" }).click()
  await page.getByTestId("result-quota").waitFor()
  await page.getByRole("button", { name: "Scanner un autre" }).click()
  await page.getByLabel("Code-barres").fill("6000000000001"); await page.getByRole("button", { name: "Chercher" }).click()
  await page.getByTestId("result-local").waitFor() // la base locale reste illimitée
  assert.deepEqual(errors, [])
  console.log("E2E fidélité OK")
  await b.close()
})().catch((e) => { console.error("ECHEC", e); process.exit(1) })
