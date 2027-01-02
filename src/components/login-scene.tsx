import { Package } from "lucide-react"

const SHOTS = ["tableau", "caisse", "produits", "clients"]

/**
 * Scène 3D du fond de connexion : un écran d'ordinateur tourne à 360°.
 * Face avant : captures du logiciel qui se succèdent. Face arrière : le logo Inventra.
 * Uniquement du CSS (transform/opacity) : fluide sur téléphone et sur Windows 7.
 */
export function LoginScene() {
  return (
    <div className="scene" aria-hidden="true">
      <div className="scene-floor" />
      <div className="scene-rings"><i /><i /><i /></div>
      <div className="scene-stage">
        <div className="pc">
          <div className="pc-face pc-front">
            {SHOTS.map((s, i) => (
              // eslint-disable-next-line @next/next/no-img-element -- images statiques de l'appli hors ligne
              <img key={s} src={`/login/${s}.jpg`} alt="" className="pc-shot" style={{ animationDelay: `${i * 5}s` }} draggable={false} />
            ))}
            <span className="pc-glare" />
          </div>
          <div className="pc-face pc-back">
            <div className="pc-logo"><Package className="h-14 w-14" /></div>
            <b>Inventra</b>
            <small>Gestion de stock et caisse</small>
          </div>
          <div className="pc-face pc-left" /><div className="pc-face pc-right" />
          <div className="pc-face pc-top" /><div className="pc-face pc-bottom" />
          <div className="ph">
            <div className="ph-face ph-front">
              {["m-tableau", "m-caisse", "m-clients"].map((m, i) => (
                // eslint-disable-next-line @next/next/no-img-element -- images statiques de l'appli hors ligne
                <img key={m} src={`/login/${m}.jpg`} alt="" className="ph-shot" style={{ animationDelay: `${i * 5}s` }} draggable={false} />
              ))}
              <span className="ph-notch" />
            </div>
            <div className="ph-face ph-back"><Package className="h-8 w-8" /></div>
            <div className="ph-face ph-left" /><div className="ph-face ph-right" />
            <div className="ph-face ph-top" /><div className="ph-face ph-bottom" />
          </div>
          <div className="pc-neck" /><div className="pc-base" />
        </div>
      </div>
    </div>
  )
}
