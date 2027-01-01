"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/store"
import { createLocalAccount, deleteLocalAccount, listLocalAccounts, setLocalAccountActive, type LocalAccount, type LocalRole } from "@/lib/localauth"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { ShieldCheck, UserPlus, Users, UserX, UserCheck, Trash2 } from "lucide-react"

export default function TeamPage() {
  const router = useRouter()
  const { user } = useAuth()
  const [accounts, setAccounts] = useState<LocalAccount[]>([])
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [role, setRole] = useState<Exclude<LocalRole, "proprietaire">>("vendeur")
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [busy, setBusy] = useState(false)

  const refresh = () => {
    if (user) setAccounts(listLocalAccounts(user.id))
  }
  useEffect(() => {
    if (user && (user.role ?? "proprietaire") !== "proprietaire") router.replace("/")
    else if (user) setAccounts(listLocalAccounts(user.id))
  }, [user, router])

  if (!user || (user.role ?? "proprietaire") !== "proprietaire") return null

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setNotice("")
    setBusy(true)
    try {
      await createLocalAccount({ username, password, role, ownerId: user.id })
      setUsername("")
      setPassword("")
      setRole("vendeur")
      refresh()
      setNotice("Compte créé sur cet appareil. Il peut maintenant se connecter sans Internet.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de créer ce compte.")
    } finally { setBusy(false) }
  }

  const toggle = (account: LocalAccount) => {
    setLocalAccountActive(account.u, user.id, !account.active)
    refresh()
  }
  const remove = (account: LocalAccount) => {
    if (!window.confirm(`Supprimer le compte « ${account.u} » ?`)) return
    deleteLocalAccount(account.u, user.id)
    refresh()
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Comptes utilisateurs</h1>
        <p className="mt-1 text-muted-foreground">Créez des accès pour votre équipe. Tout est enregistré sur cet appareil : Internet n'est pas nécessaire.</p>
      </div>

      <Card className="bg-card/70">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><UserPlus className="h-5 w-5 text-primary" />Créer un compte employé</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-2 text-sm font-medium">
              Nom d'utilisateur
              <Input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="off" placeholder="ex. vendeur01" required />
              <span className="block text-xs font-normal text-muted-foreground">3 à 24 caractères : lettres, chiffres, point, tiret ou underscore.</span>
            </label>
            <label className="space-y-2 text-sm font-medium">
              Mot de passe
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={8} placeholder="8 caractères minimum" required />
              <span className="block text-xs font-normal text-muted-foreground">Le mot de passe est haché avant son enregistrement.</span>
            </label>
            <label className="space-y-2 text-sm font-medium sm:col-span-2">
              Rôle et autorisations
              <select value={role} onChange={(e) => setRole(e.target.value as Exclude<LocalRole, "proprietaire">)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                <option value="vendeur">Vendeur — caisse et opérations quotidiennes, menus sensibles bloqués</option>
                <option value="gerant">Gérant — gestion du magasin, paramètres administrateur bloqués</option>
              </select>
            </label>
            {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
            {notice && <p role="status" className="text-sm text-emerald-600 sm:col-span-2">{notice}</p>}
            <div className="sm:col-span-2">
              <Button type="submit" disabled={busy} className="gap-2"><UserPlus size={16} />{busy ? "Création..." : "Créer le compte"}</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="bg-card/70">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Users className="h-5 w-5 text-primary" />Comptes de votre équipe ({accounts.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {accounts.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">Aucun compte employé pour le moment.</p> : accounts.map((account) => (
            <div key={account.u} className="flex flex-col gap-3 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><ShieldCheck size={18} /></div>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{account.u}</p>
                  <p className="text-xs text-muted-foreground">{account.role === "gerant" ? "Gérant" : "Vendeur"} · {account.active ? "Actif" : "Désactivé"}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => toggle(account)} className="gap-1">
                  {account.active ? <UserX size={14} /> : <UserCheck size={14} />}{account.active ? "Désactiver" : "Activer"}
                </Button>
                <Button type="button" size="sm" variant="destructive" onClick={() => remove(account)} className="gap-1"><Trash2 size={14} />Supprimer</Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground">Les comptes sont propres à cet appareil. Ils partagent les données du magasin du propriétaire. Pour utiliser les mêmes comptes sur plusieurs appareils, il faudra une synchronisation dédiée.</p>
    </div>
  )
}
