// Tests unitaires (sans réseau) : npx tsx tests/lookup.test.ts
import assert from "node:assert/strict"
import { normalizeBarcode } from "../src/lib/barcode"
import { lookupProduct, SOURCES, resetSourceHealth, type LookupSource } from "../src/lib/lookup-service"

const n = (s: string) => normalizeBarcode(s)!
assert.equal(n("3017620422003").type, "EAN-13"); assert.ok(n("3017620422003").valid)
assert.equal(n("96385074").type, "EAN-8"); assert.ok(n("96385074").valid)
assert.equal(n("036000291452").type, "UPC-A"); assert.deepEqual(n("036000291452").variants, ["0036000291452"])
assert.equal(n("9782070368228").type, "ISBN-13"); assert.ok(n("9782070368228").isbn)
const i10 = n("2-07-036822-X"); assert.equal(i10.type, "ISBN-10"); assert.equal(i10.code, "9782070368228")
const e = n("06543217"); assert.equal(e.type, "UPC-E"); assert.equal(e.code, "065100004327"); assert.ok(e.valid)
assert.equal(n("01234565").type, "EAN-8") // ambigu : lu comme EAN-8, l'UPC-E étendu est essayé en variante
assert.ok(n("01234565").variants.includes("012345000065"))
assert.equal(n("3017620422004").valid, false)
assert.equal(normalizeBarcode("abc"), null); assert.equal(normalizeBarcode("123"), null)

// Orchestrateur avec fausses sources
const mk = (id: string, tier: number, fn: LookupSource["fetch"]): LookupSource => ({ id, name: id, license: "", hint: "general", tier: () => tier, supports: () => true, fetch: fn })
const info = (name: string, source: string) => ({ barcode: "", name, brand: "", quantity: "", category: "", image: "", source })
;(async () => {
  resetSourceHealth()
  let r = await lookupProduct("3017620422003", { useCache: false, sources: [mk("a", 1, async () => null), mk("b", 1, async () => info("Nutella", "b")), mk("c", 2, async () => { throw new Error("jamais appelée") })] })
  assert.equal(r.status, "found"); assert.equal(r.info?.name, "Nutella"); assert.equal(r.reports.length, 2)
  r = await lookupProduct("3017620422003", { useCache: false, sources: [mk("a", 1, async () => null), mk("b", 2, async () => null)] })
  assert.equal(r.status, "notfound"); assert.ok(!r.partial)
  r = await lookupProduct("3017620422003", { useCache: false, sources: [mk("a", 1, async () => null), mk("b", 1, async () => { throw new Error("x") })] })
  assert.equal(r.status, "notfound"); assert.ok(r.partial)
  r = await lookupProduct("3017620422003", { useCache: false, sources: [mk("z1", 1, async () => { throw new Error("x") })] })
  assert.equal(r.status, "error")
  r = await lookupProduct("zzz"); assert.equal(r.status, "invalid")
  assert.ok(SOURCES.length >= 7)
  console.log("OK")
})()
