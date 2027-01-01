"use client"

import { useEffect, useState } from "react"
import JsBarcode from "jsbarcode"
import QRCode from "qrcode"
import { Download, MessageCircle, Printer, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useData, type Customer } from "@/lib/store"
import { isNativeApp, saveFile } from "@/lib/files"
import { cardBarcode, cardNumber, formatCardNo, tierOf, welcomeMessage, whatsappNumber } from "@/lib/loyalty"

const W = 1012
const H = 638

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src })
}
function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath()
}

/** Dessine la carte (aperçu, PNG et impression utilisent ce même dessin). */
export async function drawCard(canvas: HTMLCanvasElement, c: Customer, shop: string, logo?: string) {
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext("2d")!
  const tier = tierOf(c.points)
  ctx.clearRect(0, 0, W, H)
  ctx.save(); rr(ctx, 0, 0, W, H, 44); ctx.clip()
  const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, tier.from); g.addColorStop(1, tier.to)
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = "rgba(255,255,255,0.08)"
  ctx.beginPath(); ctx.arc(W - 90, 40, 300, 0, 7); ctx.fill()
  ctx.beginPath(); ctx.arc(120, H + 60, 260, 0, 7); ctx.fill()
  ctx.restore()

  ctx.fillStyle = tier.text
  let x = 56
  const img = logo ? await loadImage(logo) : null
  if (img) {
    ctx.fillStyle = "#fff"; rr(ctx, 56, 48, 88, 88, 20); ctx.fill()
    const s = Math.min(76 / img.width, 76 / img.height)
    ctx.drawImage(img, 56 + (88 - img.width * s) / 2, 48 + (88 - img.height * s) / 2, img.width * s, img.height * s)
    x = 164
  }
  ctx.fillStyle = tier.text; ctx.textBaseline = "middle"
  ctx.font = "700 40px system-ui, sans-serif"; ctx.fillText(shop.slice(0, 22), x, 80)
  ctx.font = "500 20px system-ui, sans-serif"; ctx.globalAlpha = 0.8; ctx.fillText("CARTE DE FIDÉLITÉ", x, 116); ctx.globalAlpha = 1

  // niveau
  const label = `★ ${tier.label.toUpperCase()}`
  ctx.font = "700 24px system-ui, sans-serif"
  const bw = ctx.measureText(label).width + 48
  ctx.fillStyle = "rgba(255,255,255,0.2)"; rr(ctx, W - 56 - bw, 62, bw, 52, 26); ctx.fill()
  ctx.fillStyle = tier.text; ctx.textAlign = "center"; ctx.fillText(label, W - 56 - bw / 2, 89); ctx.textAlign = "left"

  // client
  ctx.font = "700 58px system-ui, sans-serif"; ctx.fillText(c.name.slice(0, 24), 56, 268)
  const since = c.since ? new Date(c.since) : null
  ctx.font = "400 26px system-ui, sans-serif"; ctx.globalAlpha = 0.85
  ctx.fillText(since && !Number.isNaN(since.getTime()) ? `Membre depuis ${since.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}` : tier.perk, 56, 318)
  ctx.font = "italic 400 24px system-ui, sans-serif"; ctx.fillText("Merci pour votre confiance ❤", 56, 360); ctx.globalAlpha = 1
  ctx.font = "700 34px system-ui, sans-serif"; ctx.textAlign = "right"; ctx.fillText(`${c.points.toLocaleString("fr-FR")} pts`, W - 56, 268); ctx.textAlign = "left"

  // QR de fidélité : le même identifiant CL est aussi lisible par la caméra.
  // Le code-barres historique est conservé pour les lecteurs USB/Bluetooth.
  try {
    const qrUrl = await QRCode.toDataURL(cardBarcode(c), { width: 180, margin: 1 })
    const qrImage = await loadImage(qrUrl)
    if (qrImage) {
      const qrX = W - 56 - 120
      const qrY = 330
      ctx.fillStyle = "#fff"; rr(ctx, qrX - 8, qrY - 8, 136, 136, 14); ctx.fill()
      ctx.drawImage(qrImage, qrX, qrY, 120, 120)
    }
  } catch { /* le code-barres reste disponible si la génération QR échoue */ }

  // numéro + code-barres
  ctx.font = "600 40px ui-monospace, monospace"; ctx.fillText(formatCardNo(cardNumber(c)), 56, H - 90)
  ctx.font = "400 20px system-ui, sans-serif"; ctx.globalAlpha = 0.75; ctx.fillText("N° de carte", 56, H - 138); ctx.globalAlpha = 1
  const bc = document.createElement("canvas")
  try { JsBarcode(bc, cardBarcode(c), { format: "CODE128", width: 3, height: 70, displayValue: false, margin: 0 }) } catch { /* code illisible : on n'affiche pas de barres */ }
  if (bc.width > 0) {
    const bwid = 380; const bh = 120
    ctx.fillStyle = "#fff"; rr(ctx, W - 56 - bwid, H - 56 - bh, bwid, bh, 18); ctx.fill()
    const s = Math.min((bwid - 40) / bc.width, 1.6)
    ctx.drawImage(bc, W - 56 - bwid + (bwid - bc.width * s) / 2, H - 56 - bh + 25, bc.width * s, bh - 50)
  }
}

async function cardBlob(c: Customer, shop: string, logo?: string): Promise<Blob> {
  const cv = document.createElement("canvas")
  await drawCard(cv, c, shop, logo)
  return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("png"))), "image/png"))
}

export function LoyaltyCardDialog({ customer, onClose }: { customer: Customer | null; onClose: () => void }) {
  const settings = useData((s) => s.settings)
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null) // la fenêtre se monte après le premier rendu : ref par état
  const [copied, setCopied] = useState(false)
  const shop = settings.storeName && settings.storeName !== "Mon Magasin" ? settings.storeName : "Inventra"

  useEffect(() => {
    if (customer && canvas) drawCard(canvas, customer, shop, settings.logo).catch(() => {})
  }, [customer, canvas, shop, settings.logo])

  if (!customer) return null
  const msg = welcomeMessage(shop, customer)

  const download = async () => {
    try { await saveFile(await cardBlob(customer, shop, settings.logo), `carte-fidelite-${cardNumber(customer)}.png`) } catch { /* partage annulé */ }
  }
  const print = async () => {
    // Application téléphone : pas d'impression intégrée, on enregistre / partage l'image de la carte
    if (isNativeApp()) { await download(); return }
    const url = URL.createObjectURL(await cardBlob(customer, shop, settings.logo))
    const w = window.open("", "_blank")
    if (!w) { await download(); return }
    w.document.write(`<title>Carte de fidélité</title><style>@page{size:auto;margin:10mm}body{margin:0}img{width:85.6mm;height:53.98mm;display:block;margin:10mm}</style><img src="${url}" onload="setTimeout(()=>print(),300)">`)
    w.document.close()
  }
  const copy = async () => { try { await navigator.clipboard.writeText(msg); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { /* presse-papiers refusé */ } }

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="max-w-lg max-h-[92vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Carte de fidélité de {customer.name}</DialogTitle></DialogHeader>
        <canvas ref={setCanvas} data-testid="loyalty-canvas" className="w-full rounded-2xl shadow-xl" style={{ aspectRatio: `${W}/${H}` }} />
        <p className="text-sm text-muted-foreground whitespace-pre-line rounded-lg bg-muted/40 p-3">{msg}</p>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={download} className="gap-2"><Download size={16} />Télécharger (PNG)</Button>
          <Button variant="outline" onClick={print} className="gap-2"><Printer size={16} />{isNativeApp() ? "Partager" : "Imprimer"}</Button>
          {customer.phone && (
            <Button variant="outline" className="gap-2" onClick={() => window.open(`https://wa.me/${whatsappNumber(customer.phone)}?text=${encodeURIComponent(msg)}`, "_blank")}><MessageCircle size={16} />WhatsApp</Button>
          )}
          <Button variant="outline" onClick={copy} className="gap-2"><Copy size={16} />{copied ? "Copié ✓" : "Copier le message"}</Button>
        </div>
        <p className="text-xs text-muted-foreground">Le code-barres de la carte est reconnu à la caisse : scannez-la pour sélectionner le client.</p>
      </DialogContent>
    </Dialog>
  )
}
