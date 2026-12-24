"use client"

import { useState, useEffect } from "react"
import { useAuth, initStorage } from "@/lib/store"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Package, Languages, ShieldCheck, Copy } from "lucide-react"
import { useT, useLang, useInitLang } from "@/lib/i18n"

type Mode = "login" | "setup" | "reset" | "code"

export default function LoginPage() {
  const { login, register, resetPassword, hasAccount } = useAuth()
  useInitLang()
  const t = useT()
  const { lang, setLang } = useLang()

  const [ready, setReady] = useState(false)
  const [mode, setMode] = useState<Mode>("login")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [recovery, setRecovery] = useState("")
  const [newCode, setNewCode] = useState("")
  const [noted, setNoted] = useState(false)

  useEffect(() => {
    ;(async () => {
      await initStorage()
      try {
        const u = JSON.parse(localStorage.getItem("app_current_user") || "null")
        if (u && u.id && u.username && hasAccount()) { window.location.href = "/"; return }
      } catch {}
      setMode(hasAccount() ? "login" : "setup")
      setReady(true)
    })()
  }, [hasAccount])

  const enter = async (u: string, p: string) => {
    const ok = await login(u, p)
    if (ok === true) window.location.href = "/"
    else setError(typeof ok === "string" ? ok : "Connexion impossible")
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    if (mode === "login") {
      if (!username.trim() || !password) { setError(t("Veuillez remplir tous les champs")); return }
      setBusy(true); await enter(username, password); setBusy(false)
    } else if (mode === "setup") {
      if (!username.trim() || !password) { setError(t("Veuillez remplir tous les champs")); return }
      if (password !== confirm) { setError("Les deux mots de passe ne sont pas identiques."); return }
      setBusy(true)
      const r = await register(username, password)
      setBusy(false)
      if (!r.ok) { setError(r.error); return }
      setNewCode(r.recoveryCode); setMode("code")
    } else if (mode === "reset") {
      if (!recovery.trim() || !password) { setError(t("Veuillez remplir tous les champs")); return }
      if (password !== confirm) { setError("Les deux mots de passe ne sont pas identiques."); return }
      setBusy(true)
      const r = await resetPassword(recovery, password)
      setBusy(false)
      if (!r.ok) { setError(r.error); return }
      setNewCode(r.recoveryCode); setMode("code")
    }
  }

  const finish = async () => {
    setBusy(true)
    const name = username.trim() || (await import("@/lib/localauth")).localUsername() || ""
    await enter(name, password)
    setBusy(false)
  }

  const title = mode === "setup" ? "Créer votre compte" : mode === "reset" ? "Réinitialiser le mot de passe" : mode === "code" ? "Votre code de récupération" : ""

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-500/5 via-transparent to-purple-500/5 p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex justify-end">
          <button type="button" onClick={() => setLang(lang === "ar" ? "fr" : "ar")}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            <Languages size={16} /> {lang === "ar" ? "Français" : "العربية"}
          </button>
        </div>
        <div className="text-center space-y-2">
          <div className="inline-flex h-12 w-12 rounded-xl bg-primary items-center justify-center mx-auto">
            <Package className="h-6 w-6 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Inventra</h1>
          <p className="text-sm text-muted-foreground">{t("Logiciel de gestion de stock")}</p>
        </div>

        {!ready ? null : mode === "code" ? (
          <div className="rounded-xl border bg-card p-6 shadow-sm space-y-4">
            <h2 className="font-semibold flex items-center gap-2"><ShieldCheck size={18} className="text-green-600" /> {title}</h2>
            <p className="text-sm text-muted-foreground">
              Ce code permet de retrouver l&apos;accès si vous oubliez votre mot de passe. Il ne sera <b>plus jamais affiché</b> :
              notez-le sur papier ou prenez-le en photo, et gardez-le hors de l&apos;appareil.
            </p>
            <div className="rounded-lg bg-muted p-4 text-center font-mono text-xl tracking-widest select-all">{newCode}</div>
            <Button type="button" variant="outline" className="w-full gap-2" onClick={() => navigator.clipboard?.writeText(newCode)}><Copy size={14} /> Copier</Button>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-1" checked={noted} onChange={(e) => setNoted(e.target.checked)} />
              J&apos;ai noté mon code de récupération.
            </label>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button className="w-full h-10" disabled={!noted || busy} onClick={finish}>{busy ? t("Connexion...") : "Continuer"}</Button>
          </div>
        ) : (
          <div className="rounded-xl border bg-card p-6 shadow-sm">
            {title && <h2 className="font-semibold mb-4">{title}</h2>}
            <form onSubmit={submit} className="space-y-4">
              {mode !== "reset" && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">{mode === "setup" ? "Nom (vous ou votre commerce)" : t("Nom d'utilisateur")}</label>
                  <Input value={username} onChange={(e) => setUsername(e.target.value)} placeholder={t("Entrez votre nom")} autoCapitalize="none" autoComplete="username" />
                </div>
              )}
              {mode === "reset" && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">Code de récupération</label>
                  <Input value={recovery} onChange={(e) => setRecovery(e.target.value)} placeholder="XXXX-XXXX-XXXX-XXXX" autoCapitalize="characters" autoComplete="off" />
                </div>
              )}
              <div className="space-y-2">
                <label className="text-sm font-medium">{mode === "reset" ? "Nouveau mot de passe" : t("Mot de passe")}</label>
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t("Entrez votre mot de passe")}
                  autoComplete={mode === "login" ? "current-password" : "new-password"} />
              </div>
              {mode !== "login" && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">Confirmer le mot de passe</label>
                  <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
                </div>
              )}
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full h-10" disabled={busy}>
                {busy ? t("Connexion...") : mode === "setup" ? "Créer mon compte" : mode === "reset" ? "Changer le mot de passe" : t("Se connecter")}
              </Button>
              {mode === "login" && (
                <button type="button" className="w-full text-sm text-muted-foreground hover:underline" onClick={() => { setError(""); setPassword(""); setMode("reset") }}>
                  Mot de passe oublié ?
                </button>
              )}
              {mode === "reset" && (
                <button type="button" className="w-full text-sm text-muted-foreground hover:underline" onClick={() => { setError(""); setPassword(""); setConfirm(""); setMode("login") }}>
                  Retour à la connexion
                </button>
              )}
            </form>
          </div>
        )}

        <p className="text-xs text-center text-muted-foreground">
          Vos données restent sur cet appareil. Pensez à faire une sauvegarde régulière.
        </p>
      </div>
    </div>
  )
}
