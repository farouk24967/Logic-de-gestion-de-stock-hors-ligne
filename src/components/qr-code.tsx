"use client"

import { useEffect, useRef } from "react"
import { saveFile } from "@/lib/files"
import QRCodeLib from "qrcode"

type QRCodeProps = {
  data: string
  size?: number
  className?: string
}

export function QRCode({ data, size = 100, className = "" }: QRCodeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (canvasRef.current) {
      QRCodeLib.toCanvas(canvasRef.current, data, {
        width: size,
        margin: 2,
        color: {
          dark: "#000",
          light: "#fff",
        },
      })
    }
  }, [data, size])

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ width: size, height: size }}
    />
  )
}

export function QRCodeDownload({ data, filename = "qr-code" }: { data: string; filename?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (canvasRef.current) {
      QRCodeLib.toCanvas(canvasRef.current, data, {
        width: 200,
        margin: 2,
        color: {
          dark: "#000",
          light: "#fff",
        },
      })
    }
  }, [data])

  const handleDownload = () => {
    canvasRef.current?.toBlob((b) => { if (b) void saveFile(b, `${filename}.png`) }, "image/png")
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <canvas ref={canvasRef} style={{ width: 200, height: 200 }} />
      <button
        onClick={handleDownload}
        className="text-xs text-primary hover:underline"
      >
        Télécharger QR Code
      </button>
    </div>
  )
}
