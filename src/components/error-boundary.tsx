"use client"

import { Component, type ReactNode } from "react"
import { AlertTriangle } from "lucide-react"

type Props = { children: ReactNode }
type State = { error: Error | null }

/**
 * Filet de sécurité : si une page plante (donnée inattendue, sauvegarde ancienne…),
 * on affiche un message clair au lieu d'un écran vide. L'application et les données restent intactes.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error) {
    console.error("[Inventra] Erreur de page :", error)
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    const details = `${error.name}: ${error.message}`
    return (
      <div className="max-w-xl mx-auto mt-10 rounded-xl border bg-card p-6 space-y-4">
        <div className="flex items-center gap-3">
          <AlertTriangle className="h-6 w-6 text-amber-500" />
          <h2 className="text-lg font-semibold">Cette page n&apos;a pas pu s&apos;afficher</h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Vos données ne sont pas supprimées. Essayez de revenir au tableau de bord. Si le problème revient après une restauration,
          restaurez une sauvegarde plus récente, ou envoyez le message ci-dessous pour qu&apos;il soit corrigé.
        </p>
        <pre className="text-xs bg-muted rounded-md p-3 overflow-auto whitespace-pre-wrap">{details}</pre>
        <div className="flex gap-2 flex-wrap">
          <button className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm font-medium"
            onClick={() => { window.location.href = "/" }}>Retour au tableau de bord</button>
          <button className="h-9 px-4 rounded-md border text-sm font-medium"
            onClick={() => this.setState({ error: null })}>Réessayer cette page</button>
        </div>
      </div>
    )
  }
}
