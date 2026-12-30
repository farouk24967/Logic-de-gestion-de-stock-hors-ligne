/* eslint-disable @typescript-eslint/no-require-imports -- script Node (CommonJS) */
// E2E : reconnaissance par code-barres avec API externes simulées. Lancer : node tests/e2e-lookup.cjs (serveur dev sur 3112)
const { chromium } = require("playwright")
const assert = require("node:assert/strict")
const OFF = { status: 1, product: { product_name_fr: "Pâte à tartiner", brands: "Nutella,Ferrero", quantity: "400 g", categories: "Snacks,Pâtes à tartiner", generic_name_fr: "Pâte à tartiner aux noisettes", image_front_small_url: "" } }
;(async () => {
  const b = await chromium.launch()
  const ctx = await b.newContext()
  const page = await ctx.newPage()
  const errors = []
  page.on("pageerror", (e) => errors.push(String(e)))
  await ctx.addInitScript(() => { localStorage.setItem("app_current_user", JSON.stringify({ id: "u_local09", username: "local09", role: "proprietaire" })) })
  const calls = []
  await ctx.route(/openfoodfacts|openbeautyfacts|openproductsfacts|openpetfoodfacts|openlibrary|googleapis|upcitemdb/, (r) => {
    const u = r.request().url(); calls.push(u)
    if (u.includes("world.openfoodfacts.org") && u.includes("3017620422003")) return r.fulfill({ json: OFF })
    if (u.includes("5000000000009")) return r.fulfill({ status: 429, body: "{}" }) // limite de requêtes
    if (u.includes("googleapis") && u.includes("9782070368228")) return r.fulfill({ json: { items: [{ volumeInfo: { title: "L'Étranger", authors: ["Albert Camus"], publisher: "Gallimard", publishedDate: "1972", pageCount: 186, language: "fr" } }] } })
    if (u.includes("openlibrary")) return r.fulfill({ json: {} })
    return r.fulfill({ status: 404, json: { status: 0 } })
  })
  await page.goto("http://localhost:3112/products/")
  await page.waitForTimeout(2500)
  if (page.url().includes("bienvenue")) { await page.getByRole("button", { name: "Passer" }).click(); await page.waitForTimeout(800); await page.goto("http://localhost:3112/products/") }
  const open = async () => { await page.getByRole("button", { name: "Scanner et reconnaître le produit" }).click() }
  const search = async (c) => { await page.getByLabel("Code-barres").fill(c); await page.getByRole("button", { name: "Chercher" }).click() }

  // 1. Produit trouvé → import avec prix, stock
  await open(); await search("3017620422003")
  await page.getByTestId("result-found").waitFor()
  assert.match(await page.getByTestId("detected-code").innerText(), /3017620422003/)
  assert.equal(await page.getByTestId("result-source").innerText(), "Open Food Facts")
  await page.getByLabel("Prix d'achat").fill("300"); await page.getByLabel("Prix de vente").fill("420"); await page.getByLabel("Stock").fill("12")
  await page.getByRole("button", { name: "Importer dans Inventra" }).click()
  await page.getByTestId("import-done").waitFor()
  // 2. Rescan : déjà en local, aucun appel réseau supplémentaire
  const before = calls.length
  await search("3017620422003"); await page.getByTestId("result-local").waitFor()
  assert.equal(calls.length, before)
  await page.getByLabel("Quantité à ajouter").fill("3"); await page.getByRole("button", { name: "Ajouter au stock" }).click()
  await page.getByTestId("import-done").waitFor()
  // 3. Livre par ISBN-10 → Google Books
  await search("2-07-036822-X"); await page.getByTestId("result-found").waitFor()
  assert.equal(await page.getByTestId("result-source").innerText(), "Google Books")
  // « Modifier » ouvre la fiche préremplie
  await page.getByRole("button", { name: "Modifier", exact: true }).click()
  await page.waitForTimeout(500)
  assert.ok(await page.locator("input").evaluateAll((els) => els.some((e) => e.value.includes("Étranger"))))
  await page.keyboard.press("Escape")
  // 4. Introuvable : message exact + code prérempli à la création manuelle
  await open(); await search("4006381333931"); await page.getByTestId("result-notfound").waitFor()
  assert.match(await page.getByTestId("result-notfound").innerText(), /Produit non trouvé dans les bases externes\. Vous pouvez créer sa fiche manuellement\./)
  await page.getByRole("button", { name: "Créer manuellement" }).click(); await page.waitForTimeout(500)
  assert.ok(await page.locator("input").evaluateAll((els) => els.some((e) => e.value === "4006381333931")))
  await page.keyboard.press("Escape")
  // 5. Limite de requêtes : le scanner reste utilisable, message d'erreur clair
  await open(); await search("5000000000009"); await page.getByTestId("result-error").waitFor()
  await page.getByRole("button", { name: "Scanner un autre" }).click(); await page.getByLabel("Code-barres").waitFor()
  await page.keyboard.press("Escape")
  // 6. Hors ligne
  await ctx.setOffline(true)
  await page.evaluate(() => Object.defineProperty(navigator, "onLine", { value: false, configurable: true }))
  await open(); await search("4006381333948"); await page.getByTestId("result-offline").waitFor()
  await page.getByRole("button", { name: "Scanner un autre" }).click()
  await page.getByLabel("Code-barres").fill("3017620422003") // déjà importé : fonctionne hors ligne
  await page.getByRole("button", { name: "Chercher" }).click(); await page.getByTestId("result-local").waitFor()
  await page.keyboard.press("Escape")
  // 7. Scanner USB (frappe rapide + Entrée, hors champ)
  await page.evaluate(() => Object.defineProperty(navigator, "onLine", { value: true, configurable: true })); await ctx.setOffline(false)
  await page.mouse.click(5, 5)
  await page.keyboard.type("3017620422003", { delay: 5 }); await page.keyboard.press("Enter")
  await page.getByTestId("result-local").waitFor()
  assert.deepEqual(errors, [])
  console.log("E2E OK, appels externes :", calls.length)
  await b.close()
})().catch((e) => { console.error("ECHEC", e); process.exit(1) })
