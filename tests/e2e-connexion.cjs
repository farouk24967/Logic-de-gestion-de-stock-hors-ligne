/* eslint-disable @typescript-eslint/no-require-imports -- script Node (CommonJS) */
// E2E : connexion → étape coordonnées → enregistrement dans les paramètres. node tests/e2e-connexion.cjs [dossier-captures]
const { chromium } = require("playwright")
const assert = require("node:assert/strict")
const acc = require("../src/lib/accounts.json")[0]
const shots = process.argv[2]
;(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }); const page = await ctx.newPage(); const errs = []
  page.on("pageerror", (e) => errs.push(String(e)))
  // Test seulement : le hachage calculé est remplacé par celui du compte, pour ne pas connaître le mot de passe
  await ctx.addInitScript((h) => { const bin = Uint8Array.from(atob(h), (c) => c.charCodeAt(0)); crypto.subtle.deriveBits = async () => bin.buffer }, acc.hash)
  await page.goto("http://localhost:3112/login/"); await page.waitForTimeout(3000)
  await page.getByPlaceholder(/Entrez votre nom/).fill(acc.u); await page.getByPlaceholder(/mot de passe/).fill("x")
  await page.getByRole("button", { name: /Se connecter/ }).click()
  await page.getByText("Vos coordonnées").waitFor({ timeout: 8000 }); await page.waitForTimeout(900)
  if (shots) await page.screenshot({ path: `${shots}/profil.png` })
  await page.getByPlaceholder("Adresse e-mail").fill("amel@exemple.dz")
  await page.getByPlaceholder(/WhatsApp/).fill("0555123456")
  await page.locator("select").selectOption({ label: "16 - Alger" })
  await page.getByPlaceholder("Commune").fill("Bab Ezzouar")
  await page.getByRole("button", { name: "Enregistrer et entrer" }).click()
  await page.waitForURL((u) => !u.pathname.includes("login"), { timeout: 8000 }); await page.waitForTimeout(6000)
  const s = await page.evaluate(() => new Promise((res) => { const r = indexedDB.open("inventra_local"); r.onsuccess = () => { const g = r.result.transaction("user_data").objectStore("user_data").getAll(); g.onsuccess = () => res(g.result.map((x) => x.data && x.data.settings)) } }))
  const st = s.find((x) => x && x.whatsapp)
  assert.ok(st, "coordonnées non enregistrées"); assert.equal(st.email, "amel@exemple.dz"); assert.equal(st.commune, "Bab Ezzouar"); assert.match(st.wilaya, /Alger/)
  assert.deepEqual(errs, []); console.log("OK connexion + coordonnées", st.address); await b.close()
})()
