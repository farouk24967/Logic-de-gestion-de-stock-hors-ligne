"use client"

import { useEffect, useRef, useState } from "react"
import { prepareZXingModule, readBarcodes, type ReaderOptions } from "zxing-wasm/reader"
import { Loader2, X, CameraOff, RefreshCw } from "lucide-react"

// Moteur embarqué dans l'application (voir scripts/copy-wasm.mjs) : aucun téléchargement.
prepareZXingModule({ overrides: { locateFile: (file: string) => `/${file}` } })

const READER: ReaderOptions = {
  formats: ["QRCode", "EAN13", "EAN8", "UPCA", "UPCE", "Code128", "Code39", "ITF"],
  tryHarder: true,
  maxNumberOfSymbols: 1,
}

const CAMERA_KEY = "inventra_camera"

type Props = {
  /** Appelé avec le texte décodé. */
  onScan: (code: string) => void
  /** Appelé quand l'utilisateur ferme le scanner. */
  onClose?: () => void
  /**
   * false (défaut) : un seul scan, puis plus aucun appel (le parent ferme le scanner).
   * true : la caméra reste ouverte et chaque scan est transmis (caisse).
   */
  continuous?: boolean
  /** En mode continu, délai avant d'accepter à nouveau le même code. */
  cooldownMs?: number
  className?: string
}

function describeError(err: unknown): string {
  const name = (err as { name?: string })?.name ?? ""
  const message = (err as { message?: string })?.message ?? String(err ?? "")
  if (typeof window !== "undefined" && !window.isSecureContext) {
    return "La caméra n'est accessible qu'en HTTPS (ou sur localhost)."
  }
  if (name === "NotAllowedError" || /permission|denied/i.test(message)) {
    return "Accès à la caméra refusé. Autorisez la caméra dans votre navigateur puis réessayez."
  }
  if (name === "NotFoundError" || /no camera|not found|requested device/i.test(message)) {
    return "Aucune caméra détectée sur cet appareil."
  }
  if (name === "NotReadableError") {
    return "La caméra est utilisée par une autre application."
  }
  return message || "Impossible de démarrer la caméra."
}

export function CameraScanner({ onScan, onClose, continuous = false, cooldownMs = 1500, className = "" }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([])
  const [deviceId, setDeviceId] = useState("")
  const [activeId, setActiveId] = useState("")
  const [status, setStatus] = useState<"starting" | "scanning" | "error">("starting")
  const [errorMsg, setErrorMsg] = useState("")
  const [attempt, setAttempt] = useState(0)

  // Toujours appeler la dernière version des callbacks sans redémarrer la caméra.
  const onScanRef = useRef(onScan)
  const cooldownRef = useRef(cooldownMs)
  useEffect(() => {
    onScanRef.current = onScan
    cooldownRef.current = cooldownMs
  })

  useEffect(() => {
    let cancelled = false
    let handled = false
    let last = { code: "", at: 0 }
    let stream: MediaStream | null = null
    let timer: ReturnType<typeof setTimeout> | undefined
    const video = videoRef.current!
    const canvas = document.createElement("canvas")
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!

    const onDecode = (text: string) => {
      const code = text.trim()
      if (!code || cancelled) return
      if (continuous) {
        const now = Date.now()
        const repeated = code === last.code && now - last.at < cooldownRef.current
        // Tant que le même article reste devant la caméra, il n'est compté qu'une fois
        last = { code, at: now }
        if (!repeated) onScanRef.current(code)
      } else {
        if (handled) return
        handled = true
        onScanRef.current(code)
      }
    }

    // Analyse l'image en pleine résolution (les barres fines disparaissent sur une image réduite)
    const tick = async () => {
      if (cancelled) return
      if (video.videoWidth) {
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        ctx.drawImage(video, 0, 0)
        try {
          const [found] = await readBarcodes(ctx.getImageData(0, 0, canvas.width, canvas.height), READER)
          if (found) onDecode(found.text)
        } catch (err) {
          if (!cancelled) {
            setErrorMsg("Le lecteur de codes-barres n'a pas pu démarrer. " + ((err as Error)?.message ?? ""))
            setStatus("error")
          }
          return
        }
      }
      timer = setTimeout(tick, 120)
    }

    const open = (video: MediaTrackConstraints) =>
      navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 1920 }, height: { ideal: 1080 }, ...video } })

    void (async () => {
      try {
        const chosen = deviceId || localStorage.getItem(CAMERA_KEY) || ""
        try {
          stream = await open(chosen ? { deviceId: { exact: chosen } } : { facingMode: { ideal: "environment" } })
        } catch (first) {
          if (!chosen) throw first
          localStorage.removeItem(CAMERA_KEY) // caméra débranchée
          stream = await open({})
        }
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return }
        const track = stream.getVideoTracks()[0]
        // Mise au point continue quand la caméra le permet
        track.applyConstraints({ advanced: [{ focusMode: "continuous" } as MediaTrackConstraintSet] }).catch(() => {})
        video.srcObject = stream
        await video.play()
        const all = await navigator.mediaDevices.enumerateDevices()
        if (cancelled) return
        setCameras(all.filter((d) => d.kind === "videoinput"))
        setActiveId(track.getSettings().deviceId ?? "")
        setStatus("scanning")
        void tick()
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(describeError(err))
          setStatus("error")
        }
      }
    })()

    return () => {
      cancelled = true
      clearTimeout(timer)
      stream?.getTracks().forEach((t) => t.stop())
      video.srcObject = null
    }
  }, [continuous, attempt, deviceId])

  const chooseCamera = (id: string) => {
    localStorage.setItem(CAMERA_KEY, id)
    setStatus("starting")
    setDeviceId(id)
  }

  const retry = () => {
    setStatus("starting")
    setErrorMsg("")
    setAttempt((n) => n + 1)
  }

  return (
    <div className={`relative rounded-xl overflow-hidden bg-black ${className}`}>
      <video ref={videoRef} muted playsInline className="w-full min-h-[220px]" />

      {status === "scanning" && cameras.length > 1 && (
        <select
          value={activeId}
          onChange={(e) => chooseCamera(e.target.value)}
          aria-label="Choisir la caméra"
          className="absolute left-2 top-2 z-10 max-w-[70%] rounded-lg bg-black/60 px-2 py-1 text-xs text-white"
        >
          {cameras.map((c, i) => <option key={c.deviceId} value={c.deviceId}>{c.label || `Caméra ${i + 1}`}</option>)}
        </select>
      )}

      {status === "starting" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/70 text-white">
          <Loader2 className="h-8 w-8 animate-spin" />
          <p className="text-sm">Démarrage de la caméra…</p>
        </div>
      )}

      {status === "error" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/80 p-4 text-white">
          <CameraOff className="h-8 w-8 text-red-300" />
          <p className="text-center text-sm text-red-200">{errorMsg}</p>
          <div className="flex gap-2">
            <button onClick={retry} className="flex items-center gap-1 rounded-lg bg-white/20 px-4 py-2 text-sm font-medium hover:bg-white/30">
              <RefreshCw className="h-4 w-4" />Réessayer
            </button>
            {onClose && (
              <button onClick={onClose} className="rounded-lg bg-white/10 px-4 py-2 text-sm font-medium hover:bg-white/20">Fermer</button>
            )}
          </div>
        </div>
      )}

      {status === "scanning" && (
        <p className="pointer-events-none absolute bottom-2 left-0 right-0 text-center text-xs text-white/80 drop-shadow">
          Montrez le code-barres bien à plat, à environ 15–25 cm
        </p>
      )}

      {onClose && status !== "error" && (
        <button
          onClick={onClose}
          aria-label="Fermer la caméra"
          className="absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}
