"use client"

import { useState, useEffect } from "react"
import { useAuth, initStorage } from "@/lib/store"
import { knownUsername } from "@/lib/localauth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Package, Languages, Mail, MessageCircle, MapPin } from "lucide-react"
import { LoginScene } from "@/components/login-scene"
import { WILAYAS } from "@/lib/wilayas"
import "./login.css"
import { useT, useLang, useInitLang } from "@/lib/i18n"

export default function LoginPage() {
  const [loading, setLoading] = useState(false)
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [phase, setPhase] = useState<"login" | "leaving" | "profile">("login")
  const [profile, setProfile] = useState({ email: "", whatsapp: "", wilaya: "", commune: "" })
  const { login } = useAuth()
  useInitLang()
  const t = useT()
  const { lang, setLang } = useLang()

  useEffect(() => {
    ;(async () => {
      await initStorage()
      try {
        const u = JSON.parse(localStorage.getItem("app_current_user") || "null")
        if (u && u.id && u.username && knownUsername(u.username)) window.location.href = "/"
      } catch {}
    })()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    if (!username.trim() || !password) { setError(t("Veuillez remplir tous les champs")); return }
    setLoading(true)
    const ok = await login(username, password)
    setLoading(false)
    if (ok === true) {
      const id = useAuth.getState().user?.id
      // Première connexion sur cet appareil : on propose de renseigner ses coordonnées avant d'entrer
      if (id && !localStorage.getItem(`inventra_profile_done_${id}`)) { setPhase("leaving"); setTimeout(() => setPhase("profile"), 280) }
      else window.location.href = "/"
    } else setError(typeof ok === "string" ? t(ok) : t("Nom d'utilisateur ou mot de passe incorrect"))
  }

  const finishProfile = (save: boolean) => {
    const id = useAuth.getState().user?.id
    try {
      if (id) {
        localStorage.setItem(`inventra_profile_done_${id}`, "1")
        if (save && Object.values(profile).some((v) => v.trim())) localStorage.setItem(`inventra_profile_${id}`, JSON.stringify(profile))
      }
    } catch {}
    window.location.href = "/"
  }

  const field = "h-11 bg-white/5 border-white/15 text-white placeholder:text-white/40"
  const up = (k: keyof typeof profile) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setProfile({ ...profile, [k]: e.target.value })

  return (
    <div className="login-wrap dark">
      <div className="relative z-10 mx-auto grid min-h-screen max-w-6xl items-center gap-2 px-4 py-4 lg:grid-cols-2 lg:gap-10">
        <div className="order-1 h-[230px] lg:order-2 lg:h-[620px]"><LoginScene /></div>
        <div className="order-2 lg:order-1">
          <div className="mx-auto w-full max-w-sm space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-cyan-400 shadow-[0_0_28px_rgba(124,92,255,.8)]"><Package className="h-6 w-6 text-white" /></div>
                <div><h1 className="text-2xl font-bold tracking-tight text-white">Inventra</h1><p className="text-xs text-white/60">{t("Logiciel de gestion de stock")}</p></div>
              </div>
              <button type="button" onClick={() => setLang(lang === "ar" ? "fr" : "ar")} className="inline-flex items-center gap-1.5 text-sm text-white/70 hover:text-white">
                <Languages size={16} /> {lang === "ar" ? "Français" : "العربية"}
              </button>
            </div>

            <div className="login-card-3d">
              {phase !== "profile" ? (
                <div className={`login-face p-6 ${phase === "leaving" ? "flip-out" : "flip-in"}`}>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-white/90">{t("Nom d'utilisateur")}</label>
                      <Input className={field} value={username} onChange={(e) => setUsername(e.target.value)} placeholder={t("Entrez votre nom")} autoCapitalize="none" autoComplete="username" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-white/90">{t("Mot de passe")}</label>
                      <Input className={field} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t("Entrez votre mot de passe")} autoComplete="current-password" />
                    </div>
                    {error && <p className="text-sm text-red-300">{error}</p>}
                    <Button type="submit" className="btn-aura h-11 w-full" disabled={loading || phase === "leaving"}>
                      {loading ? t("Connexion...") : t("Se connecter")}
                    </Button>
                  </form>
                </div>
              ) : (
                <div className="login-face flip-in p-6">
                  <div className="mb-4">
                    <h2 className="text-lg font-semibold text-white">Vos coordonnées</h2>
                    <p className="text-sm text-white/60">Facultatif : elles serviront à vos factures et à votre fiche commerce. Vous pourrez les changer plus tard.</p>
                  </div>
                  <div className="space-y-3">
                    <div className="relative"><Mail size={16} className="absolute left-3 top-3.5 text-white/50" /><Input className={`${field} pl-9`} type="email" inputMode="email" placeholder="Adresse e-mail" value={profile.email} onChange={up("email")} autoComplete="email" /></div>
                    <div className="relative"><MessageCircle size={16} className="absolute left-3 top-3.5 text-white/50" /><Input className={`${field} pl-9`} type="tel" inputMode="tel" placeholder="Numéro WhatsApp (0555 12 34 56)" value={profile.whatsapp} onChange={up("whatsapp")} autoComplete="tel" /></div>
                    <div className="relative"><MapPin size={16} className="absolute left-3 top-3.5 text-white/50" />
                      <select className={`${field} w-full rounded-md border pl-9 pr-2 text-sm`} value={profile.wilaya} onChange={up("wilaya")}>
                        <option value="" className="text-black">Wilaya</option>
                        {WILAYAS.map((w) => <option key={w} value={w} className="text-black">{w}</option>)}
                      </select>
                    </div>
                    <Input className={field} placeholder="Commune" value={profile.commune} onChange={up("commune")} />
                  </div>
                  <div className="mt-5 space-y-2">
                    <Button type="button" className="btn-aura h-11 w-full" onClick={() => finishProfile(true)}>Enregistrer et entrer</Button>
                    <button type="button" className="w-full text-sm text-white/60 hover:text-white" onClick={() => finishProfile(false)}>Passer pour l&apos;instant</button>
                  </div>
                </div>
              )}
            </div>

            <p className="text-center text-xs text-white/50">
              {t("Accès réservé. Vos identifiants vous ont été fournis.")} Vos données restent sur cet appareil.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
