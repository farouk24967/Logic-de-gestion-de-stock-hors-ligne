"use client"

import { useEffect, useState } from "react"
import { Sunrise, Moon, RotateCcw, Check } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/lib/store"
import { loadModule, saveModule } from "@/lib/modules-data"
import { ADHKAR, SESSION_LABEL, type Session } from "@/lib/adhkar"
import { dayKey } from "@/lib/jours"

type State = { day: string; counts: Record<string, number>; times: Record<Session, string> }
const freshState = (): State => ({ day: dayKey(new Date()), counts: {}, times: { matin: "06:30", soir: "17:30" } })
const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`

export default function AdhkarPage() {
  const user = useAuth((s) => s.user)
  const [state, setState] = useState<State | null>(null)
  const [session, setSession] = useState<Session>(new Date().getHours() < 12 ? "matin" : "soir")
  const [now, setNow] = useState<Date>(() => new Date())

  useEffect(() => {
    if (!user) return
    loadModule<State>(user.id, "adhkar", freshState()).then((s) => {
      // Un nouveau jour remet les compteurs à zéro ; les heures de rappel sont conservées
      const today = dayKey(new Date())
      setState(s.day === today ? { ...freshState(), ...s } : { ...freshState(), times: s.times ?? freshState().times })
    })
  }, [user])

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(id)
  }, [])

  const persist = async (next: State) => {
    setState(next)
    if (user) await saveModule(user.id, "adhkar", next)
  }

  if (!state) return <p className="text-sm text-muted-foreground">Chargement…</p>

  const items = ADHKAR.filter((a) => a.session === session)
  const doneOf = (id: string, repeat: number) => (state.counts[id] ?? 0) >= repeat
  const doneCount = items.filter((a) => doneOf(a.id, a.repeat)).length
  const sessionDone = doneCount === items.length
  const reminderDue = !sessionDone && hhmm(now) >= state.times[session]

  const tap = (id: string, repeat: number) => {
    const c = state.counts[id] ?? 0
    if (c >= repeat) return
    persist({ ...state, counts: { ...state.counts, [id]: c + 1 } })
  }
  const resetSession = () => {
    const counts = { ...state.counts }
    for (const a of items) delete counts[a.id]
    persist({ ...state, counts })
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Adhkar</h2>
        <p className="text-muted-foreground mt-1">Invocations du matin et du soir. Votre progression est enregistrée pour la journée.</p>
      </div>

      {reminderDue && (
        <Card className="border-amber-500/60">
          <CardContent className="pt-6 text-sm">
            C&apos;est l&apos;heure de vos adhkar du {SESSION_LABEL[session].toLowerCase()} ({state.times[session]}). Il vous reste {items.length - doneCount} invocation(s).
          </CardContent>
        </Card>
      )}

      <div className="flex gap-2">
        {(["matin", "soir"] as Session[]).map((s) => (
          <Button key={s} variant={session === s ? "default" : "outline"} className="gap-2" onClick={() => setSession(s)}>
            {s === "matin" ? <Sunrise size={16} /> : <Moon size={16} />} {SESSION_LABEL[s]}
          </Button>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">{SESSION_LABEL[session]} · {doneCount}/{items.length} terminée(s)</CardTitle>
          {sessionDone ? <span className="text-sm text-green-700 flex items-center gap-1"><Check size={16} /> Terminé</span> : null}
        </CardHeader>
        <CardContent className="space-y-4">
          {items.map((a) => {
            const c = state.counts[a.id] ?? 0
            const done = c >= a.repeat
            return (
              <div key={a.id} className={`rounded-lg border p-4 ${done ? "bg-green-50 dark:bg-green-950/30" : ""}`}>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-medium text-sm">{a.title}</span>
                  <span className="text-xs text-muted-foreground">{c}/{a.repeat}</span>
                </div>
                <p dir="rtl" lang="ar" className="text-right text-lg leading-loose font-serif">{a.text}</p>
                <div className="mt-3 flex justify-end">
                  <Button variant={done ? "outline" : "default"} disabled={done} onClick={() => tap(a.id, a.repeat)}>
                    {done ? "Fait" : "Compter +1"}
                  </Button>
                </div>
              </div>
            )
          })}
          <div className="flex items-center gap-3 pt-2">
            <Button variant="outline" size="sm" className="gap-2" onClick={resetSession}><RotateCcw size={14} /> Recommencer cette série</Button>
          </div>
          <p className="text-xs text-muted-foreground">Textes courants. Vous pouvez demander leur remplacement par vos textes exacts.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Heures de rappel</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap items-center gap-4 text-sm">
          <label className="flex items-center gap-2">Matin
            <input type="time" className="h-9 rounded-md border bg-background px-2" value={state.times.matin}
              onChange={(e) => persist({ ...state, times: { ...state.times, matin: e.target.value } })} />
          </label>
          <label className="flex items-center gap-2">Soir
            <input type="time" className="h-9 rounded-md border bg-background px-2" value={state.times.soir}
              onChange={(e) => persist({ ...state, times: { ...state.times, soir: e.target.value } })} />
          </label>
          <p className="w-full text-xs text-muted-foreground">Le rappel s&apos;affiche quand l&apos;application est ouverte à cette heure.</p>
        </CardContent>
      </Card>
    </div>
  )
}
